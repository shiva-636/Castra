"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, CheckCircle2, Sparkles, ArrowRight } from "lucide-react";
import { AppShell, DifficultyBadge } from "@/components/AppShell";
import { formatMoney } from "@/lib/utils";

function PracticeContent() {
  const sp = useSearchParams();
  const [q, setQ] = useState("");
  const [language, setLanguage] = useState(sp.get("language") || "ALL");
  const [difficulty, setDifficulty] = useState("ALL");
  const [topic, setTopic] = useState("ALL");
  const [minXp, setMinXp] = useState("0");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      const url = new URLSearchParams({ q, language, difficulty, topic, minXp });
      fetch(`/api/challenges?${url.toString()}`)
        .then((r) => r.json())
        .then(setData)
        .finally(() => setLoading(false));
    }, 150);
    return () => clearTimeout(timer);
  }, [q, language, difficulty, topic, minXp]);

  const daily = data?.challenges?.find((c: any) => c.isDaily);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 space-y-6">
      <div>
        <p className="text-xs font-mono uppercase tracking-widest text-ink-muted mb-1">Practice Arena</p>
        <h1 className="font-editorial text-3xl sm:text-4xl text-ink">Unlimited challenges. Zero artificial limits.</h1>
        <p className="text-sm text-ink-secondary mt-1">
          Retry any challenge freely. First verified solution awards XP and virtual currency once atomically.
        </p>
      </div>

      {daily && (
        <Link
          href={`/practice/${daily.id}`}
          className="castra-card-hover p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-accent-soft/40 border-accent/25"
        >
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent-text">
              <Sparkles className="h-3.5 w-3.5" /> Daily Featured Challenge
            </span>
            <h2 className="font-editorial text-2xl text-ink">{daily.title}</h2>
            <p className="text-xs text-ink-secondary font-mono">
              {daily.code} · {daily.language.name} · {daily.topic} · +{daily.xpReward} XP · {formatMoney(daily.moneyReward)}
            </p>
          </div>
          <span className="castra-btn-primary shrink-0">
            Open Workspace <ArrowRight className="h-4 w-4" />
          </span>
        </Link>
      )}

      {/* Filters */}
      <div className="castra-card p-4 grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="h-4 w-4 text-ink-muted absolute left-3 top-2.5" />
          <input
            className="castra-input pl-9"
            placeholder="Search by title, ID (CH-PY-001), or topic..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select className="castra-input" value={language} onChange={(e) => setLanguage(e.target.value)}>
          <option value="ALL">All Languages</option>
          {data?.languages?.map((l: any) => (
            <option key={l.slug} value={l.slug}>{l.name}</option>
          ))}
        </select>
        <select className="castra-input" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
          <option value="ALL">All Difficulties</option>
          <option value="EASY">Easy</option>
          <option value="MEDIUM">Medium</option>
          <option value="HARD">Hard</option>
          <option value="EXPERT">Expert</option>
        </select>
        <div className="flex gap-2">
          <select className="castra-input" value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="ALL">All Topics</option>
            {data?.topics?.map((t: string) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select className="castra-input w-28" value={minXp} onChange={(e) => setMinXp(e.target.value)} aria-label="Minimum XP">
            <option value="0">Any XP</option>
            <option value="25">25+ XP</option>
            <option value="50">50+ XP</option>
            <option value="100">100+ XP</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="castra-card overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-border bg-elevated/60 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
            <tr>
              <th className="py-3 px-4 w-10">Status</th>
              <th className="py-3 px-4">ID</th>
              <th className="py-3 px-4">Challenge</th>
              <th className="py-3 px-4">Language</th>
              <th className="py-3 px-4">Difficulty</th>
              <th className="py-3 px-4">Topic</th>
              <th className="py-3 px-4 text-right">Reward</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr><td colSpan={7} className="py-12 text-center text-ink-muted">Loading challenges...</td></tr>
            ) : data?.challenges?.length === 0 ? (
              <tr><td colSpan={7} className="py-12 text-center text-ink-muted">No challenges match your filters.</td></tr>
            ) : (
              data?.challenges?.map((c: any) => (
                <tr key={c.id} className="hover:bg-elevated/40 transition-colors">
                  <td className="py-3.5 px-4">
                    {c.solved ? (
                      <CheckCircle2 className="h-4 w-4 text-sage" aria-label="Solved" />
                    ) : (
                      <span className="inline-block h-2 w-2 rounded-full bg-border-strong ml-1" />
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-ink-muted whitespace-nowrap">{c.code}</td>
                  <td className="py-3.5 px-4 font-medium text-ink">
                    <Link href={`/practice/${c.id}`} className="hover:text-accent-text transition-colors">
                      {c.title}
                    </Link>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className="inline-flex rounded-sm px-2 py-0.5 font-mono text-[11px] font-semibold text-white"
                      style={{ backgroundColor: c.language.color }}
                    >
                      {c.language.name}
                    </span>
                  </td>
                  <td className="py-3.5 px-4"><DifficultyBadge difficulty={c.difficulty} /></td>
                  <td className="py-3.5 px-4 text-xs text-ink-secondary whitespace-nowrap">{c.topic}</td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs whitespace-nowrap">
                    <span className="text-accent-text font-semibold">+{c.xpReward} XP</span>
                    <span className="text-ink-muted ml-2">{formatMoney(c.moneyReward)}</span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function PracticePage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="p-8 text-sm text-ink-muted">Loading arena...</div>}>
        <PracticeContent />
      </Suspense>
    </AppShell>
  );
}
