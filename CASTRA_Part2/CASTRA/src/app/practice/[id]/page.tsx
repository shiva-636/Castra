"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useParams, useSearchParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowLeft,
  Play,
  Send,
  CheckCircle2,
  XCircle,
  Clock,
  Cpu,
  Loader2,
  RotateCcw,
  Eye,
  Lock,
  Sparkles,
} from "lucide-react";
import { DifficultyBadge, StatusBadge } from "@/components/AppShell";
import { useApp } from "@/components/Providers";
import { cn, formatMoney, timeAgo } from "@/lib/utils";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => <div className="h-full w-full flex items-center justify-center text-sm text-ink-muted bg-surface">Loading editor...</div>,
});

function WorkspaceInner() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const battleId = sp.get("battleId") || undefined;
  const competitionId = sp.get("competitionId") || undefined;

  const { theme, toast } = useApp();
  const [challenge, setChallenge] = useState<any>(null);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [code, setCode] = useState("");
  const [customInput, setCustomInput] = useState("");
  const [leftTab, setLeftTab] = useState<"description" | "submissions" | "solution">("description");
  const [rightTab, setRightTab] = useState<"console" | "preview" | "tests">("tests");
  const [running, setRunning] = useState<"RUN" | "SUBMIT" | null>(null);
  const [lastResult, setLastResult] = useState<any>(null);
  const [rewardBanner, setRewardBanner] = useState<any>(null);

  useEffect(() => {
    fetch(`/api/challenges/${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (!d.challenge) return;
        setChallenge(d.challenge);
        setSubmissions(d.submissions || []);
        setCode(d.challenge.starterCode || "");
        setCustomInput(d.challenge.sampleTestCases?.[0]?.input || "");
        if (d.challenge.language.slug === "html" || d.challenge.language.slug === "css") {
          setRightTab("preview");
        }
      });
  }, [id]);

  async function runAction(mode: "RUN" | "SUBMIT") {
    if (!challenge) return;
    setRunning(mode);
    setRewardBanner(null);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeId: challenge.id,
          sourceCode: code,
          mode,
          customInput,
          battleId,
          competitionId,
        }),
      });
      if (res.status === 401) {
        toast({ type: "error", title: "Sign in required", message: "Please sign in to execute and submit code." });
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        toast({ type: "error", title: "Execution failed", message: data.error });
        return;
      }
      setLastResult(data.result);
      setRightTab(mode === "RUN" && !isWeb ? "console" : "tests");

      if (mode === "SUBMIT") {
        // Refresh submissions & potential unlocked editorial
        const refreshed = await fetch(`/api/challenges/${challenge.id}`).then((r) => r.json());
        if (refreshed.challenge) {
          setChallenge(refreshed.challenge);
          setSubmissions(refreshed.submissions || []);
        }
        if (data.result.status === "ACCEPTED") {
          if (data.reward?.granted) {
            setRewardBanner(data.reward);
            toast({
              type: "success",
              title: `Accepted! +${data.reward.xpAwarded} XP · ${formatMoney(data.reward.moneyAwarded)}`,
            });
          } else {
            toast({ type: "success", title: "Accepted!", message: "All tests passed (already rewarded previously)." });
          }
        } else {
          toast({ type: "error", title: data.result.status.replace(/_/g, " "), message: `${data.result.passedTests}/${data.result.totalTests} test cases passed.` });
        }
      }
    } finally {
      setRunning(null);
    }
  }

  const isWeb = challenge?.language?.slug === "html" || challenge?.language?.slug === "css";
  const previewSrcDoc = !challenge
    ? ""
    : challenge.language.slug === "css"
    ? `<!doctype html><html><head><style>${code}</style></head><body>${challenge.evalConfigJson?.previewHtml || "<button class='castra-btn'>Preview</button>"}</body></html>`
    : `<!doctype html><html><head><style>body{font-family:system-ui,sans-serif;padding:18px;background:#faf9f6;color:#1f1e1d;}article{background:#fff;border:1px solid #e5e1d8;border-radius:12px;padding:18px;}input,button{padding:8px 12px;border-radius:8px;border:1px solid #d4cec2;margin-top:4px;display:block;}button{background:#c96442;color:#fff;border:none;cursor:pointer;margin-top:12px;}</style></head><body>${code}</body></html>`;

  if (!challenge) {
    return <div className="h-screen flex items-center justify-center text-sm text-ink-muted bg-canvas">Loading workspace...</div>;
  }

  return (
    <div className="h-screen flex flex-col bg-canvas overflow-hidden">
      {/* Top Toolbar */}
      <header className="h-14 shrink-0 border-b border-border bg-surface px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link href={battleId ? `/battles/${battleId}` : "/practice"} className="castra-btn-ghost p-1.5" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-ink-muted">{challenge.code}</span>
              <h1 className="text-sm font-semibold text-ink truncate">{challenge.title}</h1>
              {challenge.solved && <CheckCircle2 className="h-4 w-4 text-sage shrink-0" />}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-ink-muted">
              <span>{challenge.language.name}</span>
              <span>·</span>
              <DifficultyBadge difficulty={challenge.difficulty} />
              <span className="hidden sm:inline font-mono text-accent-text">+{challenge.xpReward} XP · {formatMoney(challenge.moneyReward)}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button onClick={() => setCode(challenge.starterCode)} className="castra-btn-ghost text-xs" title="Reset starter code">
            <RotateCcw className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Reset</span>
          </button>
          <button onClick={() => runAction("RUN")} disabled={Boolean(running)} className="castra-btn-secondary text-xs py-1.5">
            {running === "RUN" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            Run
          </button>
          <button onClick={() => runAction("SUBMIT")} disabled={Boolean(running)} className="castra-btn-primary text-xs py-1.5">
            {running === "SUBMIT" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            Submit
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 grid lg:grid-cols-12">
        {/* Left Pane: Problem Statement */}
        <section className="lg:col-span-5 border-r border-border bg-surface flex flex-col min-h-0">
          <div className="flex border-b border-border px-2">
            {(["description", "submissions", "solution"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setLeftTab(tab)}
                className={cn(
                  "px-3.5 py-2.5 text-xs font-medium capitalize border-b-2 transition-colors",
                  leftTab === tab ? "border-accent text-ink" : "border-transparent text-ink-muted hover:text-ink"
                )}
              >
                {tab === "solution" ? "Editorial" : tab}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {rewardBanner && (
              <div className="rounded-md border border-sage/40 bg-sage-soft p-4 space-y-1">
                <p className="text-sm font-semibold text-sage flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4" /> First Verified Completion Reward!
                </p>
                <p className="text-xs text-ink">
                  Credited <strong>+{rewardBanner.xpAwarded} XP</strong> and <strong>{formatMoney(rewardBanner.moneyAwarded)}</strong>
                  {rewardBanner.leveledUp ? ` · Leveled up to Level ${rewardBanner.newLevel}!` : ""}
                </p>
              </div>
            )}

            {leftTab === "description" && (
              <>
                <div className="castra-prose text-sm">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{challenge.descriptionMarkdown}</ReactMarkdown>
                </div>

                {challenge.inputFormat && (
                  <div>
                    <h3 className="castra-label">Input Format</h3>
                    <p className="text-xs text-ink-secondary whitespace-pre-wrap">{challenge.inputFormat}</p>
                  </div>
                )}
                {challenge.outputFormat && (
                  <div>
                    <h3 className="castra-label">Output Format</h3>
                    <p className="text-xs text-ink-secondary whitespace-pre-wrap">{challenge.outputFormat}</p>
                  </div>
                )}

                {challenge.setupSql && (
                  <div>
                    <h3 className="castra-label">Database Schema & Seed</h3>
                    <pre className="rounded-sm border border-border bg-elevated p-3 text-[11px] font-mono overflow-x-auto text-ink">
                      {challenge.setupSql.trim()}
                    </pre>
                  </div>
                )}

                {Array.isArray(challenge.examplesJson) && challenge.examplesJson.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="castra-label">Examples</h3>
                    {challenge.examplesJson.map((ex: any, i: number) => (
                      <div key={i} className="rounded-sm border border-border bg-elevated/50 p-3 text-xs space-y-1.5 font-mono">
                        <div><span className="text-ink-muted">Input:</span> <pre className="mt-0.5 text-ink whitespace-pre-wrap">{ex.input}</pre></div>
                        <div><span className="text-ink-muted">Output:</span> <pre className="mt-0.5 text-ink whitespace-pre-wrap">{ex.output}</pre></div>
                        {ex.explanation && <p className="font-sans text-ink-secondary pt-1">{ex.explanation}</p>}
                      </div>
                    ))}
                  </div>
                )}

                {challenge.constraints && (
                  <div>
                    <h3 className="castra-label">Constraints</h3>
                    <pre className="rounded-sm bg-elevated px-3 py-2 text-xs font-mono text-ink-secondary whitespace-pre-wrap">{challenge.constraints}</pre>
                  </div>
                )}

                <div className="flex flex-wrap gap-4 pt-2 text-[11px] text-ink-muted border-t border-border">
                  <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> Time Limit: {challenge.timeLimitMs} ms</span>
                  <span className="flex items-center gap-1"><Cpu className="h-3.5 w-3.5" /> Memory: {challenge.memoryLimitMb} MB</span>
                  <span className="flex items-center gap-1"><Lock className="h-3.5 w-3.5" /> {challenge.hiddenTestCount} hidden tests</span>
                </div>
              </>
            )}

            {leftTab === "submissions" && (
              <div className="space-y-2">
                {submissions.length === 0 ? (
                  <p className="text-sm text-ink-muted">No submissions for this challenge yet.</p>
                ) : (
                  submissions.map((s) => (
                    <div key={s.id} className="rounded-sm border border-border p-3 flex items-center justify-between text-xs">
                      <div>
                        <StatusBadge status={s.status} />
                        <p className="font-mono text-ink-muted mt-1">
                          {s.passedTests}/{s.totalTests} tests · {s.executionTimeMs} ms · {s.mode}
                        </p>
                      </div>
                      <span className="text-ink-muted">{timeAgo(s.createdAt)}</span>
                    </div>
                  ))
                )}
              </div>
            )}

            {leftTab === "solution" && (
              challenge.solutionCode ? (
                <div className="space-y-4">
                  <div className="castra-prose text-sm">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{challenge.solutionExplanation || ""}</ReactMarkdown>
                  </div>
                  <pre className="rounded-sm border border-border bg-elevated p-4 text-xs font-mono overflow-x-auto text-ink">
                    {challenge.solutionCode}
                  </pre>
                </div>
              ) : (
                <div className="py-10 text-center space-y-2">
                  <Lock className="h-6 w-6 text-ink-muted mx-auto" />
                  <p className="text-sm font-medium text-ink">Editorial locked</p>
                  <p className="text-xs text-ink-muted">Solve and pass all test cases to unlock the reference solution and explanation.</p>
                </div>
              )
            )}
          </div>
        </section>

        {/* Right Pane: Monaco Editor + Output/Preview */}
        <section className="lg:col-span-7 flex flex-col min-h-0">
          <div className="flex-1 min-h-[300px] border-b border-border">
            <MonacoEditor
              height="100%"
              language={challenge.language.monacoId}
              value={code}
              onChange={(val) => setCode(val ?? "")}
              theme={theme === "dark" ? "vs-dark" : "vs"}
              options={{
                fontSize: 13.5,
                fontFamily: "var(--font-mono), JetBrains Mono, monospace",
                minimap: { enabled: false },
                automaticLayout: true,
                scrollBeyondLastLine: false,
                tabSize: 2,
                padding: { top: 14 },
              }}
            />
          </div>

          {/* Bottom Console / Test Results / HTML-CSS Preview */}
          <div className="h-64 shrink-0 flex flex-col bg-surface">
            <div className="flex items-center justify-between border-b border-border px-3">
              <div className="flex">
                <button
                  onClick={() => setRightTab("tests")}
                  className={cn("px-3 py-2 text-xs font-medium border-b-2", rightTab === "tests" ? "border-accent text-ink" : "border-transparent text-ink-muted")}
                >
                  Test Results
                </button>
                <button
                  onClick={() => setRightTab("console")}
                  className={cn("px-3 py-2 text-xs font-medium border-b-2", rightTab === "console" ? "border-accent text-ink" : "border-transparent text-ink-muted")}
                >
                  Input / Output
                </button>
                {isWeb && (
                  <button
                    onClick={() => setRightTab("preview")}
                    className={cn("px-3 py-2 text-xs font-medium border-b-2 flex items-center gap-1", rightTab === "preview" ? "border-accent text-ink" : "border-transparent text-ink-muted")}
                  >
                    <Eye className="h-3.5 w-3.5" /> Live Preview
                  </button>
                )}
              </div>
              {lastResult && (
                <div className="flex items-center gap-3 text-[11px] font-mono">
                  <StatusBadge status={lastResult.status} />
                  <span className="text-ink-muted hidden sm:inline">{lastResult.executionTimeMs} ms</span>
                  <span className="text-ink-muted hidden md:inline">{lastResult.engineUsed}</span>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-3.5">
              {rightTab === "preview" && isWeb ? (
                <iframe
                  title="Live HTML/CSS Preview"
                  sandbox="allow-scripts"
                  srcDoc={previewSrcDoc}
                  className="w-full h-full rounded-sm border border-border bg-white"
                />
              ) : rightTab === "console" ? (
                <div className="grid sm:grid-cols-2 gap-3 h-full">
                  <div className="flex flex-col">
                    <label className="castra-label">Custom Stdin</label>
                    <textarea
                      className="castra-input font-mono text-xs flex-1 resize-none"
                      value={customInput}
                      onChange={(e) => setCustomInput(e.target.value)}
                      placeholder="Enter custom test input..."
                    />
                  </div>
                  <div className="flex flex-col">
                    <label className="castra-label">Output / Errors</label>
                    <pre className="flex-1 rounded-sm border border-border bg-elevated p-2.5 text-xs font-mono overflow-auto text-ink whitespace-pre-wrap">
                      {lastResult
                        ? lastResult.compileOutput || lastResult.stderr || lastResult.stdout || "(no output)"
                        : "Click Run to execute against your custom input."}
                    </pre>
                  </div>
                </div>
              ) : lastResult ? (
                <div className="space-y-2">
                  {lastResult.compileOutput && (
                    <pre className="rounded-sm bg-amber-soft text-amber p-3 text-xs font-mono whitespace-pre-wrap">
                      {lastResult.compileOutput}
                    </pre>
                  )}
                  <div className="grid sm:grid-cols-2 gap-2">
                    {lastResult.testResults?.map((tr: any) => (
                      <div key={tr.testCaseId} className="rounded-sm border border-border p-2.5 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-ink flex items-center gap-1.5">
                            {tr.passed ? <CheckCircle2 className="h-3.5 w-3.5 text-sage" /> : <XCircle className="h-3.5 w-3.5 text-crimson" />}
                            {tr.isHidden ? `Hidden Case #${tr.index}` : `Case #${tr.index}`}
                          </span>
                          <span className="font-mono text-[10px] text-ink-muted">{tr.executionTimeMs} ms</span>
                        </div>
                        {tr.description && <p className="text-[11px] text-ink-muted">{tr.description}</p>}
                        {tr.error && <p className="text-[11px] text-crimson font-mono">{tr.error}</p>}
                        {!tr.isHidden && tr.expectedPreview !== undefined && !tr.passed && (
                          <div className="pt-1 font-mono text-[10px] text-ink-secondary">
                            <div>Expected: {tr.expectedPreview}</div>
                            <div>Got: {tr.actualPreview ?? "(empty)"}</div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-ink-muted py-6 text-center">
                  Run your code to test output, or click <strong>Submit</strong> for full hidden test evaluation and atomic XP rewards.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function WorkspacePage() {
  return (
    <Suspense fallback={<div className="h-screen flex items-center justify-center text-sm text-ink-muted">Loading...</div>}>
      <WorkspaceInner />
    </Suspense>
  );
}
