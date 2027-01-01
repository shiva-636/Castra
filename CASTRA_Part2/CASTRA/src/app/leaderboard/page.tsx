"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUp, ArrowDown, Minus, Sparkles, Search, Trophy } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { cn, formatNumber } from "@/lib/utils";

const SCOPES = [
  { key: "GLOBAL", label: "Global" },
  { key: "WEEKLY", label: "Weekly" },
  { key: "MONTHLY", label: "Monthly" },
  { key: "ALL_TIME", label: "All-Time" },
  { key: "SEASONAL", label: "Seasonal" },
  { key: "LANGUAGE", label: "Language" },
  { key: "COMPETITION", label: "Competition" },
];

export default function LeaderboardPage() {
  const [scope, setScope] = useState("GLOBAL");
  const [scopeKey, setScopeKey] = useState("default");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ scope, key: scopeKey, q, page: String(page), pageSize: "20" });
    fetch(`/api/leaderboard?${params.toString()}`)
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, [scope, scopeKey, q, page]);

  const movementIcon = (m: string) => {
    if (m === "UP") return <span className="inline-flex items-center text-sage text-[11px] font-medium"><ArrowUp className="h-3 w-3" /> Up</span>;
    if (m === "DOWN") return <span className="inline-flex items-center text-crimson text-[11px] font-medium"><ArrowDown className="h-3 w-3" /> Down</span>;
    if (m === "NEW") return <span className="inline-flex items-center text-accent-text text-[11px] font-medium gap-0.5"><Sparkles className="h-3 w-3" /> New</span>;
    return <span className="inline-flex items-center text-ink-muted text-[11px]"><Minus className="h-3 w-3" /></span>;
  };

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-ink-muted mb-1">Database-Driven Rankings</p>
            <h1 className="font-editorial text-3xl sm:text-4xl text-ink">CASTRA Leaderboards</h1>
            <p className="text-sm text-ink-secondary mt-1">
              Calculated live from verified XP transactions with deterministic tie-breaking (XP → Solved → Accuracy → Username).
            </p>
          </div>
          {data?.meta?.activeSeason && scope === "SEASONAL" && (
            <span className="castra-badge bg-accent-soft text-accent-text px-3 py-1.5">{data.meta.activeSeason.name}</span>
          )}
        </div>

        {/* Scope Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
          {SCOPES.map((s) => (
            <button
              key={s.key}
              onClick={() => {
                setScope(s.key);
                setPage(1);
                if (s.key === "LANGUAGE") setScopeKey(data?.meta?.languages?.[0]?.slug || "python");
                else if (s.key === "COMPETITION") setScopeKey(data?.meta?.competitions?.[0]?.id || "default");
                else setScopeKey("default");
              }}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors",
                scope === s.key ? "bg-accent text-white border-accent" : "bg-surface border-border text-ink-secondary hover:bg-elevated"
              )}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Secondary Selectors + Search */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="h-4 w-4 text-ink-muted absolute left-3 top-2.5" />
            <input
              className="castra-input pl-9"
              placeholder="Search username or player ID..."
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1); }}
            />
          </div>
          {scope === "LANGUAGE" && (
            <select className="castra-input w-44" value={scopeKey} onChange={(e) => setScopeKey(e.target.value)}>
              {data?.meta?.languages?.map((l: any) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
            </select>
          )}
          {scope === "COMPETITION" && (
            <select className="castra-input w-64" value={scopeKey} onChange={(e) => setScopeKey(e.target.value)}>
              {data?.meta?.competitions?.map((c: any) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          )}
        </div>

        {/* Top Three Podium */}
        {!loading && data?.topThree?.length > 0 && !q && (
          <div className="grid sm:grid-cols-3 gap-4">
            {data.topThree.map((p: any, idx: number) => (
              <Link
                key={p.userId}
                href={`/profile/${p.username}`}
                className={cn(
                  "castra-card-hover p-5 flex flex-col items-center text-center gap-2",
                  idx === 0 && "border-accent/50 bg-accent-soft/30"
                )}
              >
                <div className="flex items-center gap-1.5 text-xs font-mono uppercase text-ink-muted">
                  <Trophy className={cn("h-4 w-4", idx === 0 ? "text-accent" : idx === 1 ? "text-ink-secondary" : "text-amber")} />
                  Rank #{p.rank}
                </div>
                <div className="h-12 w-12 rounded-full bg-elevated border border-border flex items-center justify-center font-semibold text-sm text-ink">
                  {p.username.slice(0, 2).toUpperCase()}
                </div>
                <p className="font-semibold text-ink">{p.username}</p>
                <p className="font-mono text-sm text-accent-text font-semibold">{formatNumber(p.xp)} {scope === "COMPETITION" ? "pts" : "XP"}</p>
                <p className="text-[11px] text-ink-muted">Lvl {p.level} · {p.challengesCompleted} solved · {p.accuracy}% acc</p>
              </Link>
            ))}
          </div>
        )}

        {/* Current User Pinned Rank */}
        {data?.currentUserEntry && (
          <div className="rounded-md border border-accent/30 bg-accent-soft/40 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-medium text-ink">
              Your Position: <span className="font-mono font-bold text-accent-text">#{data.currentUserEntry.rank}</span> ({data.currentUserEntry.username})
            </span>
            <span className="font-mono text-xs text-ink-secondary">
              {formatNumber(data.currentUserEntry.xp)} {scope === "COMPETITION" ? "pts" : "XP"} · {data.currentUserEntry.challengesCompleted} solved · {data.currentUserEntry.accuracy}% acc
            </span>
          </div>
        )}

        {/* Full Table */}
        <div className="castra-card overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-border bg-elevated/60 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">Trend</th>
                <th className="py-3 px-4">Player</th>
                <th className="py-3 px-4 text-right">Level</th>
                <th className="py-3 px-4 text-right">{scope === "COMPETITION" ? "Points" : "XP"}</th>
                <th className="py-3 px-4 text-right">Solved</th>
                <th className="py-3 px-4 text-right">Accuracy</th>
                <th className="py-3 px-4 text-right">Wins</th>
                <th className="py-3 px-4 text-right">Streak</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr><td colSpan={9} className="py-12 text-center text-ink-muted">Calculating live rankings...</td></tr>
              ) : data?.entries?.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-ink-muted">
                    No ranked players yet in this scope. Register and solve challenges to claim #1!
                  </td>
                </tr>
              ) : (
                data?.entries?.map((e: any) => (
                  <tr key={e.userId} className="hover:bg-elevated/40 transition-colors">
                    <td className="py-3 px-4 font-mono font-semibold text-ink">#{e.rank}</td>
                    <td className="py-3 px-4">{movementIcon(e.movement)}</td>
                    <td className="py-3 px-4">
                      <Link href={`/profile/${e.username}`} className="flex items-center gap-2.5 hover:text-accent-text">
                        <span className="h-7 w-7 rounded-full bg-elevated flex items-center justify-center text-[11px] font-semibold text-ink-secondary">
                          {e.username.slice(0, 2).toUpperCase()}
                        </span>
                        <div>
                          <p className="font-medium text-ink">{e.username}</p>
                          <p className="font-mono text-[10px] text-ink-muted">{e.playerCode}</p>
                        </div>
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs">{e.level}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-accent-text">{formatNumber(e.xp)}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs">{e.challengesCompleted}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs">{e.accuracy}%</td>
                    <td className="py-3 px-4 text-right font-mono text-xs">{e.wins}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs">{e.streak}d</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {data && data.total > data.pageSize && (
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Showing page {page} of {Math.ceil(data.total / data.pageSize)}</span>
            <div className="flex gap-2">
              <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="castra-btn-secondary text-xs py-1.5">Previous</button>
              <button disabled={page * data.pageSize >= data.total} onClick={() => setPage((p) => p + 1)} className="castra-btn-secondary text-xs py-1.5">Next</button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
