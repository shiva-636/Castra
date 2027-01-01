"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock, CheckCircle2 } from "lucide-react";
import { AppShell, DifficultyBadge } from "@/components/AppShell";
import { cn } from "@/lib/utils";

export default function LearningHubPage() {
  const [languages, setLanguages] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [activeLang, setActiveLang] = useState("ALL");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/learn?language=${encodeURIComponent(activeLang)}`)
      .then((r) => r.json())
      .then((d) => {
        setLanguages(d.languages || []);
        setCourses(d.courses || []);
      })
      .finally(() => setLoading(false));
  }, [activeLang]);

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-ink-muted mb-1">Learning Hub</p>
          <h1 className="font-editorial text-3xl sm:text-4xl text-ink">Structured paths across eight languages</h1>
          <p className="text-sm text-ink-secondary mt-1">
            Learn through concise explanations, runnable examples, assessments, mini-projects, and linked practice challenges.
          </p>
        </div>

        {/* Language Pills */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveLang("ALL")}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors",
              activeLang === "ALL" ? "bg-accent text-white border-accent" : "bg-surface border-border text-ink-secondary hover:bg-elevated"
            )}
          >
            All Languages
          </button>
          {languages.map((l) => (
            <button
              key={l.slug}
              onClick={() => setActiveLang(l.slug)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors",
                activeLang === l.slug ? "bg-accent text-white border-accent" : "bg-surface border-border text-ink-secondary hover:bg-elevated"
              )}
            >
              {l.name}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => <div key={i} className="castra-card h-52 animate-pulse bg-elevated/60" />)}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {courses.map((c) => (
              <Link key={c.id} href={`/learn/${c.slug}`} className="castra-card-hover p-6 flex flex-col justify-between group">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className="rounded-sm px-2 py-0.5 font-mono text-[11px] font-semibold text-white"
                      style={{ backgroundColor: c.language.color }}
                    >
                      {c.language.name}
                    </span>
                    <DifficultyBadge difficulty={c.difficulty} />
                  </div>
                  <h2 className="font-editorial text-xl text-ink group-hover:text-accent-text transition-colors">{c.title}</h2>
                  <p className="text-xs text-ink-secondary mt-2 leading-relaxed">{c.summary}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-border space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-ink-muted">
                    <span className="flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" /> {c.completedLessons}/{c.totalLessons} lessons</span>
                    <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {c.estimatedMinutes} min</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-elevated overflow-hidden">
                    <div className="h-full rounded-full bg-sage transition-all" style={{ width: `${c.progressPct}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-xs font-medium text-accent-text">
                    <span>{c.progressPct === 100 ? "Completed" : c.progressPct > 0 ? "Continue path" : "Start learning"}</span>
                    {c.progressPct === 100 ? <CheckCircle2 className="h-3.5 w-3.5 text-sage" /> : <ArrowRight className="h-3.5 w-3.5" />}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
