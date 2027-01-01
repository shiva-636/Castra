"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowLeft, CheckCircle2, Circle, Code2, Sparkles, ArrowRight } from "lucide-react";
import { AppShell, DifficultyBadge } from "@/components/AppShell";
import { useApp } from "@/components/Providers";
import { cn } from "@/lib/utils";

export default function CourseDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { toast } = useApp();
  const [course, setCourse] = useState<any>(null);
  const [selectedId, setSelectedId] = useState<string>("");
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizResult, setQuizResult] = useState<{ score: number; submitted: boolean } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/learn/${slug}`)
      .then((r) => r.json())
      .then((d) => {
        setCourse(d.course);
        const firstIncomplete = d.course?.lessons?.find((l: any) => !l.completed) || d.course?.lessons?.[0];
        if (firstIncomplete) setSelectedId(firstIncomplete.id);
      });
  }, [slug]);

  const activeLesson = course?.lessons?.find((l: any) => l.id === selectedId);

  async function markComplete(score?: number) {
    if (!activeLesson) return;
    setSaving(true);
    try {
      const res = await fetch("/api/learn/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId: activeLesson.id, completed: true, score }),
      });
      if (res.status === 401) {
        toast({ type: "error", title: "Sign in required", message: "Sign in to save lesson progress and earn XP." });
        return;
      }
      const d = await res.json();
      setCourse((prev: any) => ({
        ...prev,
        lessons: prev.lessons.map((l: any) => (l.id === activeLesson.id ? { ...l, completed: true } : l)),
      }));
      toast({
        type: "success",
        title: d.rewardGranted ? `Lesson complete! +${d.xpAwarded} XP` : "Progress saved",
      });
    } finally {
      setSaving(false);
    }
  }

  function submitQuiz() {
    const qs: any[] = activeLesson?.quizJson || [];
    if (!qs.length) return;
    const correct = qs.filter((q, idx) => quizAnswers[idx] === q.answerIndex).length;
    const pct = Math.round((correct / qs.length) * 100);
    setQuizResult({ score: pct, submitted: true });
    if (pct >= 70) markComplete(pct);
  }

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        <Link href="/learn" className="inline-flex items-center gap-1.5 text-sm text-ink-secondary hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Back to Learning Hub
        </Link>

        {!course ? (
          <div className="castra-card h-72 animate-pulse bg-elevated/60" />
        ) : (
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Lesson Outline */}
            <aside className="lg:col-span-4 space-y-4">
              <div className="castra-card p-5 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-sm px-2 py-0.5 text-[11px] font-mono font-semibold text-white" style={{ backgroundColor: course.language.color }}>
                    {course.language.name}
                  </span>
                  <DifficultyBadge difficulty={course.difficulty} />
                </div>
                <h1 className="font-editorial text-2xl text-ink">{course.title}</h1>
                <p className="text-xs text-ink-secondary leading-relaxed">{course.summary}</p>
              </div>

              <div className="castra-card divide-y divide-border overflow-hidden">
                {course.lessons.map((l: any, i: number) => (
                  <button
                    key={l.id}
                    onClick={() => {
                      setSelectedId(l.id);
                      setQuizAnswers({});
                      setQuizResult(null);
                    }}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors",
                      selectedId === l.id ? "bg-accent-soft" : "hover:bg-elevated/60"
                    )}
                  >
                    {l.completed ? (
                      <CheckCircle2 className="h-4 w-4 text-sage shrink-0" />
                    ) : (
                      <Circle className="h-4 w-4 text-ink-muted shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-ink truncate">{i + 1}. {l.title}</p>
                      <p className="text-[11px] text-ink-muted font-mono">{l.kind.replace(/_/g, " ")} · +{l.xpReward} XP</p>
                    </div>
                  </button>
                ))}
              </div>
            </aside>

            {/* Lesson Body */}
            <section className="lg:col-span-8">
              {activeLesson && (
                <div className="castra-card p-6 sm:p-8 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                    <div>
                      <p className="text-[11px] font-mono uppercase tracking-widest text-accent-text">{activeLesson.kind.replace(/_/g, " ")}</p>
                      <h2 className="font-editorial text-3xl text-ink mt-1">{activeLesson.title}</h2>
                    </div>
                    <span className="castra-badge bg-elevated text-ink-secondary font-mono">+{activeLesson.xpReward} XP</span>
                  </div>

                  <div className="castra-prose text-sm sm:text-base">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{activeLesson.contentMarkdown}</ReactMarkdown>
                  </div>

                  {activeLesson.codeExample && (
                    <div className="rounded-md border border-border overflow-hidden">
                      <div className="bg-elevated px-4 py-2 text-xs font-mono text-ink-muted flex items-center gap-2 border-b border-border">
                        <Code2 className="h-3.5 w-3.5" /> Example ({course.language.name})
                      </div>
                      <pre className="p-4 bg-surface text-xs sm:text-sm font-mono overflow-x-auto text-ink">
                        <code>{activeLesson.codeExample}</code>
                      </pre>
                    </div>
                  )}

                  {/* Interactive Quiz */}
                  {Array.isArray(activeLesson.quizJson) && activeLesson.quizJson.length > 0 && (
                    <div className="rounded-md border border-border bg-elevated/50 p-5 space-y-5">
                      <h3 className="text-base font-semibold text-ink flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-accent" /> Knowledge Check
                      </h3>
                      {activeLesson.quizJson.map((q: any, idx: number) => (
                        <div key={idx} className="space-y-2">
                          <p className="text-sm font-medium text-ink">{idx + 1}. {q.question}</p>
                          <div className="space-y-1.5">
                            {q.options.map((opt: string, oi: number) => (
                              <label
                                key={oi}
                                className={cn(
                                  "flex items-center gap-2.5 rounded-sm border px-3 py-2 text-sm cursor-pointer transition-colors",
                                  quizAnswers[idx] === oi ? "border-accent bg-accent-soft/50" : "border-border bg-surface hover:bg-elevated"
                                )}
                              >
                                <input
                                  type="radio"
                                  name={`q-${idx}`}
                                  checked={quizAnswers[idx] === oi}
                                  onChange={() => setQuizAnswers((p) => ({ ...p, [idx]: oi }))}
                                />
                                <span>{opt}</span>
                              </label>
                            ))}
                          </div>
                          {quizResult?.submitted && (
                            <p className={cn("text-xs mt-1", quizAnswers[idx] === q.answerIndex ? "text-sage" : "text-crimson")}>
                              {q.explanation}
                            </p>
                          )}
                        </div>
                      ))}
                      <div className="flex items-center gap-3">
                        <button onClick={submitQuiz} className="castra-btn-primary text-xs">Check Answers</button>
                        {quizResult?.submitted && (
                          <span className="text-sm font-medium text-ink">Score: {quizResult.score}%</span>
                        )}
                      </div>
                    </div>
                  )}

                  {activeLesson.challenge && (
                    <Link
                      href={`/practice/${activeLesson.challenge.id}`}
                      className="flex items-center justify-between rounded-md border border-accent/30 bg-accent-soft/40 p-4 hover:bg-accent-soft/70 transition-colors"
                    >
                      <div>
                        <p className="text-xs font-mono text-accent-text uppercase">Linked Practice Challenge</p>
                        <p className="text-sm font-semibold text-ink mt-0.5">{activeLesson.challenge.code} — {activeLesson.challenge.title}</p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-accent-text" />
                    </Link>
                  )}

                  <div className="pt-4 border-t border-border flex items-center justify-between">
                    <button
                      onClick={() => markComplete()}
                      disabled={saving || activeLesson.completed}
                      className={activeLesson.completed ? "castra-btn-secondary text-sage" : "castra-btn-primary"}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {activeLesson.completed ? "Completed" : saving ? "Saving..." : "Mark Lesson Complete"}
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}
