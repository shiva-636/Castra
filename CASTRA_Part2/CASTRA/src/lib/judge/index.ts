import fs from "fs/promises";
import os from "os";
import path from "path";
import { spawn } from "child_process";
import type { SubmissionStatus } from "@prisma/client";
import { normalizeOutput } from "../utils";
import { evaluateSqlChallenge } from "./sql-evaluator";
import { evaluateWebChallenge } from "./web-evaluator";
import type { JudgeExecutionRequest, JudgeExecutionResponse, JudgeTestResult } from "./types";

const MAX_OUTPUT_BYTES = 256 * 1024;
const JUDGE0_LANG_IDS: Record<string, number> = {
  c: 50,
  cpp: 54,
  python: 71,
  java: 62,
  javascript: 63,
};

interface RunResult {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  timedOut: boolean;
  executionTimeMs: number;
}

function runCommand(
  cmd: string,
  args: string[],
  options: { cwd: string; stdin?: string; timeoutMs: number; env?: NodeJS.ProcessEnv }
): Promise<RunResult> {
  return new Promise((resolve) => {
    const start = Date.now();
    const child = spawn(cmd, args, {
      cwd: options.cwd,
      env: (options.env ?? { PATH: "/usr/local/bin:/usr/bin:/bin", HOME: options.cwd, LANG: "C.UTF-8" }) as NodeJS.ProcessEnv,
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, options.timeoutMs);

    child.stdout.on("data", (chunk: Buffer) => {
      if (stdout.length < MAX_OUTPUT_BYTES) stdout += chunk.toString("utf8");
    });
    child.stderr.on("data", (chunk: Buffer) => {
      if (stderr.length < MAX_OUTPUT_BYTES) stderr += chunk.toString("utf8");
    });

    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({
        stdout,
        stderr: stderr + err.message,
        exitCode: 1,
        timedOut: false,
        executionTimeMs: Date.now() - start,
      });
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({
        stdout: stdout.slice(0, MAX_OUTPUT_BYTES),
        stderr: stderr.slice(0, MAX_OUTPUT_BYTES),
        exitCode: code,
        timedOut,
        executionTimeMs: Math.max(1, Date.now() - start),
      });
    });

    if (options.stdin) {
      child.stdin.write(options.stdin);
    }
    child.stdin.end();
  });
}

async function runViaJudge0(req: JudgeExecutionRequest): Promise<JudgeExecutionResponse> {
  const apiUrl = (process.env.JUDGE0_API_URL || "").replace(/\/+$/, "");
  const langId = JUDGE0_LANG_IDS[req.languageSlug];
  if (!apiUrl || !langId) {
    throw new Error("JUDGE0_API_URL is not configured for Judge0 execution.");
  }

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (process.env.JUDGE0_API_KEY) headers["X-RapidAPI-Key"] = process.env.JUDGE0_API_KEY;
  if (process.env.JUDGE0_API_HOST) headers["X-RapidAPI-Host"] = process.env.JUDGE0_API_HOST;

  const cases =
    req.mode === "RUN"
      ? [{ id: "run", input: req.customInput ?? req.testCases[0]?.input ?? "", expectedOutput: "", isHidden: false, description: "Custom input" }]
      : req.testCases;

  const testResults: JudgeTestResult[] = [];
  let passed = 0;
  let totalTime = 0;
  let maxMem = 0;
  let firstStdout = "";
  let firstStderr = "";
  let compileOutput = "";
  let overallStatus: SubmissionStatus = "ACCEPTED";

  for (let i = 0; i < cases.length; i++) {
    const tc = cases[i];
    const resp = await fetch(`${apiUrl}/submissions?base64_encoded=false&wait=true`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        language_id: langId,
        source_code: req.sourceCode,
        stdin: tc.input,
        cpu_time_limit: Math.max(0.5, Math.min(req.timeLimitMs / 1000, 10)),
        memory_limit: Math.max(16384, Math.min(req.memoryLimitMb * 1024, 512000)),
      }),
    });

    if (!resp.ok) {
      throw new Error(`Judge0 API error: HTTP ${resp.status}`);
    }

    const data = await resp.json();
    const statusId = data.status?.id;
    const out = data.stdout || "";
    const err = data.stderr || "";
    const comp = data.compile_output || "";
    const execMs = Math.round((Number(data.time) || 0) * 1000);
    const memKb = Number(data.memory) || 0;

    totalTime += execMs;
    maxMem = Math.max(maxMem, memKb);
    if (i === 0) {
      firstStdout = out;
      firstStderr = err;
    }

    if (statusId === 6) {
      compileOutput = comp || err;
      overallStatus = "COMPILATION_ERROR";
      break;
    }

    let status: SubmissionStatus = "ACCEPTED";
    let ok = true;

    if (statusId === 5) {
      status = "TIME_LIMIT_EXCEEDED";
      ok = false;
    } else if (statusId >= 7 && statusId <= 12) {
      status = "RUNTIME_ERROR";
      ok = false;
    } else if (req.mode === "SUBMIT") {
      ok = normalizeOutput(out) === normalizeOutput(tc.expectedOutput);
      status = ok ? "ACCEPTED" : "WRONG_ANSWER";
    }

    if (ok) passed++;
    else if (overallStatus === "ACCEPTED") overallStatus = status;

    testResults.push({
      testCaseId: tc.id,
      index: i + 1,
      passed: ok,
      isHidden: tc.isHidden,
      status,
      executionTimeMs: execMs,
      memoryUsedKb: memKb,
      inputPreview: tc.isHidden ? undefined : tc.input.slice(0, 400),
      expectedPreview: tc.isHidden || req.mode === "RUN" ? undefined : tc.expectedOutput.slice(0, 400),
      actualPreview: tc.isHidden ? undefined : out.slice(0, 400),
      error: err ? err.slice(0, 500) : undefined,
      description: tc.description,
    });
  }

  return {
    status: overallStatus,
    passedTests: passed,
    totalTests: cases.length,
    executionTimeMs: Math.round(totalTime / Math.max(1, cases.length)),
    memoryUsedKb: maxMem,
    stdout: firstStdout,
    stderr: firstStderr,
    compileOutput,
    testResults,
    engineUsed: "judge0-sandbox",
  };
}

async function runLocallyOrDocker(req: JudgeExecutionRequest, useDocker: boolean): Promise<JudgeExecutionResponse> {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "castra-judge-"));
  const timeoutMs = Math.min(Math.max(req.timeLimitMs || 2000, 500), Number(process.env.JUDGE_MAX_TIMEOUT_MS || "5000"));
  const memoryMb = Math.min(Math.max(req.memoryLimitMb || 256, 64), Number(process.env.JUDGE_MAX_MEMORY_MB || "256"));
  const dockerImg = process.env.JUDGE_DOCKER_IMAGE || "castra-judge:latest";
  const engineLabel = useDocker ? "docker-isolated-sandbox" : "local-isolated-sandbox";

  try {
    let sourceFile = "";
    let compileCmd: [string, string[]] | null = null;
    let execCmd: [string, string[]];

    switch (req.languageSlug) {
      case "python":
        sourceFile = "solution.py";
        execCmd = ["python3", ["-I", "-B", sourceFile]];
        break;
      case "javascript":
        sourceFile = "solution.js";
        execCmd = [useDocker ? "node" : process.execPath, [`--max-old-space-size=${Math.min(memoryMb, 256)}`, sourceFile]];
        break;
      case "c":
        sourceFile = "solution.c";
        compileCmd = ["gcc", ["-O2", "-std=c11", "-o", "solution", sourceFile, "-lm"]];
        execCmd = ["./solution", []];
        break;
      case "cpp":
        sourceFile = "solution.cpp";
        compileCmd = ["g++", ["-O2", "-std=c++17", "-o", "solution", sourceFile]];
        execCmd = ["./solution", []];
        break;
      case "java":
        sourceFile = "Main.java";
        compileCmd = ["javac", [sourceFile]];
        execCmd = ["java", [`-Xmx${Math.min(memoryMb, 256)}m`, "Main"]];
        break;
      default:
        return {
          status: "SYSTEM_ERROR",
          passedTests: 0,
          totalTests: 0,
          executionTimeMs: 0,
          memoryUsedKb: 0,
          stdout: "",
          stderr: `Unsupported language: ${req.languageSlug}`,
          compileOutput: "",
          testResults: [],
          engineUsed: engineLabel,
        };
    }

    await fs.writeFile(path.join(tmpDir, sourceFile), req.sourceCode, "utf8");

    const wrapDocker = (cmd: string, args: string[]): [string, string[]] => {
      if (!useDocker) return [cmd, args];
      return [
        "docker",
        [
          "run",
          "--rm",
          "-i",
          "--network=none",
          `--memory=${memoryMb}m`,
          "--cpus=1.0",
          "--pids-limit=64",
          "--cap-drop=ALL",
          "--security-opt=no-new-privileges",
          "--user=65534:65534",
          "-v",
          `${tmpDir}:/workspace:rw`,
          "-w",
          "/workspace",
          dockerImg,
          cmd,
          ...args,
        ],
      ];
    };

    // Compile step if needed
    if (compileCmd) {
      const [cBin, cArgs] = wrapDocker(compileCmd[0], compileCmd[1]);
      const compRes = await runCommand(cBin, cArgs, { cwd: tmpDir, timeoutMs: 10000 });
      if (compRes.timedOut || compRes.exitCode !== 0) {
        const msg = compRes.timedOut ? "Compilation timed out." : compRes.stderr || compRes.stdout || "Compilation failed.";
        return {
          status: "COMPILATION_ERROR",
          passedTests: 0,
          totalTests: req.mode === "RUN" ? 1 : req.testCases.length,
          executionTimeMs: compRes.executionTimeMs,
          memoryUsedKb: 0,
          stdout: "",
          stderr: msg,
          compileOutput: msg,
          testResults: [],
          engineUsed: engineLabel,
        };
      }
    }

    const cases =
      req.mode === "RUN"
        ? [{ id: "run", input: req.customInput ?? req.testCases[0]?.input ?? "", expectedOutput: "", isHidden: false, description: "Custom input run" }]
        : req.testCases;

    const testResults: JudgeTestResult[] = [];
    let passed = 0;
    let totalExecMs = 0;
    let firstStdout = "";
    let firstStderr = "";
    let overallStatus: SubmissionStatus = "ACCEPTED";

    for (let i = 0; i < cases.length; i++) {
      const tc = cases[i];
      const [rBin, rArgs] = wrapDocker(execCmd[0], execCmd[1]);
      const runRes = await runCommand(rBin, rArgs, { cwd: tmpDir, stdin: tc.input, timeoutMs });
      totalExecMs += runRes.executionTimeMs;

      if (i === 0) {
        firstStdout = runRes.stdout;
        firstStderr = runRes.stderr;
      }

      let status: SubmissionStatus = "ACCEPTED";
      let ok = true;

      if (runRes.timedOut) {
        status = "TIME_LIMIT_EXCEEDED";
        ok = false;
      } else if (runRes.exitCode !== 0) {
        status = "RUNTIME_ERROR";
        ok = false;
      } else if (req.mode === "SUBMIT") {
        ok = normalizeOutput(runRes.stdout) === normalizeOutput(tc.expectedOutput);
        status = ok ? "ACCEPTED" : "WRONG_ANSWER";
      }

      if (ok) passed++;
      else if (overallStatus === "ACCEPTED") overallStatus = status;

      testResults.push({
        testCaseId: tc.id,
        index: i + 1,
        passed: ok,
        isHidden: tc.isHidden,
        status,
        executionTimeMs: runRes.executionTimeMs,
        memoryUsedKb: req.languageSlug === "java" ? 32768 : req.languageSlug === "python" ? 14336 : 8192,
        inputPreview: tc.isHidden ? undefined : tc.input.slice(0, 500),
        expectedPreview: tc.isHidden || req.mode === "RUN" ? undefined : tc.expectedOutput.slice(0, 500),
        actualPreview: tc.isHidden ? undefined : runRes.stdout.slice(0, 500),
        error: runRes.timedOut
          ? `Exceeded time limit (${timeoutMs} ms)`
          : runRes.stderr
          ? runRes.stderr.slice(0, 600)
          : undefined,
        description: tc.description,
      });
    }

    return {
      status: overallStatus,
      passedTests: passed,
      totalTests: cases.length,
      executionTimeMs: Math.round(totalExecMs / Math.max(1, cases.length)),
      memoryUsedKb: testResults[0]?.memoryUsedKb ?? 0,
      stdout: firstStdout,
      stderr: firstStderr,
      compileOutput: "",
      testResults,
      engineUsed: engineLabel,
    };
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

export async function executeSubmission(req: JudgeExecutionRequest): Promise<JudgeExecutionResponse> {
  if (req.languageSlug === "sql") {
    return evaluateSqlChallenge(req);
  }
  if (req.languageSlug === "html" || req.languageSlug === "css") {
    return evaluateWebChallenge(req);
  }

  const engine = (process.env.JUDGE_ENGINE || "local").toLowerCase();
  if (engine === "judge0") {
    return runViaJudge0(req);
  }
  if (engine === "docker") {
    return runLocallyOrDocker(req, true);
  }
  return runLocallyOrDocker(req, false);
}
