import initSqlJs from "sql.js";
import type { JudgeExecutionRequest, JudgeExecutionResponse, JudgeTestResult } from "./types";

let sqlPromise: ReturnType<typeof initSqlJs> | null = null;
function getSql() {
  if (!sqlPromise) {
    sqlPromise = initSqlJs();
  }
  return sqlPromise;
}

const FORBIDDEN_SQL = /\b(attach|detach|pragma|vacuum|reindex|drop|alter|create|insert|update|delete|replace|truncate|load_extension)\b/i;

function normalizeRows(columns: string[], values: unknown[][]): Array<Record<string, unknown>> {
  const lowerCols = columns.map((c) => c.toLowerCase());
  return values.map((row) => {
    const obj: Record<string, unknown> = {};
    lowerCols.forEach((col, i) => {
      const v = row[i];
      obj[col] = typeof v === "number" ? Number(v.toFixed(6)) : v;
    });
    return obj;
  });
}

function normalizeExpected(expected: Array<Record<string, unknown>>): Array<Record<string, unknown>> {
  return expected.map((row) => {
    const obj: Record<string, unknown> = {};
    Object.keys(row).forEach((k) => {
      const v = row[k];
      obj[k.toLowerCase()] = typeof v === "number" ? Number(v.toFixed(6)) : v;
    });
    return obj;
  });
}

function canonicalRowString(rows: Array<Record<string, unknown>>): string {
  return JSON.stringify(
    rows.map((r) => {
      const sorted: Record<string, unknown> = {};
      Object.keys(r)
        .sort()
        .forEach((k) => {
          sorted[k] = r[k];
        });
      return sorted;
    })
  );
}

export async function evaluateSqlChallenge(req: JudgeExecutionRequest): Promise<JudgeExecutionResponse> {
  const started = Date.now();
  const trimmed = req.sourceCode.trim();

  if (!trimmed) {
    return {
      status: "COMPILATION_ERROR",
      passedTests: 0,
      totalTests: req.testCases.length,
      executionTimeMs: 0,
      memoryUsedKb: 0,
      stdout: "",
      stderr: "SQL query cannot be empty.",
      compileOutput: "SQL query cannot be empty.",
      testResults: [],
      engineUsed: "sqlite-wasm-sandbox",
    };
  }

  // Strip SQL comments before checking for mutating commands
  const stripped = trimmed
    .replace(/--.*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .trim();

  if (FORBIDDEN_SQL.test(stripped)) {
    return {
      status: "RUNTIME_ERROR",
      passedTests: 0,
      totalTests: req.testCases.length,
      executionTimeMs: Date.now() - started,
      memoryUsedKb: 0,
      stdout: "",
      stderr: "Only read-only SELECT / WITH queries are permitted in SQL evaluation.",
      compileOutput: "",
      testResults: [],
      engineUsed: "sqlite-wasm-sandbox",
    };
  }

  if (!/^(select|with)\b/i.test(stripped)) {
    return {
      status: "COMPILATION_ERROR",
      passedTests: 0,
      totalTests: req.testCases.length,
      executionTimeMs: Date.now() - started,
      memoryUsedKb: 0,
      stdout: "",
      stderr: "Query must begin with SELECT or WITH.",
      compileOutput: "Query must begin with SELECT or WITH.",
      testResults: [],
      engineUsed: "sqlite-wasm-sandbox",
    };
  }

  const SQL = await getSql();
  const db = new SQL.Database();
  try {
    if (req.setupSql) {
      db.run(req.setupSql);
    }

    const queryStart = Date.now();
    const res = db.exec(trimmed);
    const execMs = Math.max(1, Date.now() - queryStart);

    const first = res[0];
    const columns = first?.columns ?? [];
    const values = (first?.values ?? []).slice(0, 500);
    const actualRows = normalizeRows(columns, values);
    const stdoutText =
      columns.length > 0
        ? [columns.join(" | "), "-".repeat(Math.min(60, columns.join(" | ").length)), ...values.map((r) => r.join(" | "))].join("\n")
        : "(0 rows returned)";

    if (req.mode === "RUN") {
      return {
        status: "ACCEPTED",
        passedTests: 1,
        totalTests: 1,
        executionTimeMs: execMs,
        memoryUsedKb: 2048,
        stdout: stdoutText,
        stderr: "",
        compileOutput: "",
        testResults: [
          {
            testCaseId: "run",
            index: 1,
            passed: true,
            isHidden: false,
            status: "ACCEPTED",
            executionTimeMs: execMs,
            memoryUsedKb: 2048,
            actualPreview: stdoutText.slice(0, 1200),
            description: "Query executed against isolated database",
          },
        ],
        engineUsed: "sqlite-wasm-sandbox",
      };
    }

    const testResults: JudgeTestResult[] = [];
    let passed = 0;

    for (let i = 0; i < req.testCases.length; i++) {
      const tc = req.testCases[i];
      let expectedRows: Array<Record<string, unknown>> = [];
      try {
        expectedRows = normalizeExpected(JSON.parse(tc.expectedOutput));
      } catch {
        expectedRows = [];
      }

      const ok = canonicalRowString(actualRows) === canonicalRowString(expectedRows);
      if (ok) passed++;

      testResults.push({
        testCaseId: tc.id,
        index: i + 1,
        passed: ok,
        isHidden: tc.isHidden,
        status: ok ? "ACCEPTED" : "WRONG_ANSWER",
        executionTimeMs: execMs,
        memoryUsedKb: 2048,
        expectedPreview: tc.isHidden ? undefined : JSON.stringify(expectedRows, null, 2),
        actualPreview: tc.isHidden ? undefined : JSON.stringify(actualRows, null, 2),
        description: tc.description,
      });
    }

    return {
      status: passed === req.testCases.length && req.testCases.length > 0 ? "ACCEPTED" : "WRONG_ANSWER",
      passedTests: passed,
      totalTests: req.testCases.length,
      executionTimeMs: execMs,
      memoryUsedKb: 2048,
      stdout: stdoutText,
      stderr: "",
      compileOutput: "",
      testResults,
      engineUsed: "sqlite-wasm-sandbox",
    };
  } catch (err: any) {
    const msg = err?.message || "SQL execution error";
    return {
      status: "RUNTIME_ERROR",
      passedTests: 0,
      totalTests: req.testCases.length,
      executionTimeMs: Date.now() - started,
      memoryUsedKb: 0,
      stdout: "",
      stderr: msg,
      compileOutput: msg,
      testResults: [],
      engineUsed: "sqlite-wasm-sandbox",
    };
  } finally {
    db.close();
  }
}
