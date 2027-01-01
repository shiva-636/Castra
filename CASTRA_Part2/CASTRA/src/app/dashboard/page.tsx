"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Flame,
  Trophy,
  Wallet,
  Target,
  Award,
  ArrowRight,
  Code2,
  CheckCircle2,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { AppShell, DifficultyBadge, StatusBadge } from "@/components/AppShell";
import { formatMoney, formatNumber, timeAgo } from "@/lib/utils";

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [unauth, setUnauth] = useState(false);

  useEffect(() => {
    fetch("/api/dashboard")
      .then(async (r) => {
        if (r.status === 401) {
          setUnauth(true);
          return;
        }
        setData(await r.json());
      })
      .finally(() => setLoading(false));
  }, []);

  if (unauth) {
    return (
      <AppShell>
        <div className="max-w-xl mx-auto px-6 py-24 text-center space-y-4">
          <h1 className="font-editorial text-3xl text-ink">Sign in to view your dashboard</h1>
          <p className="text-sm text-ink-secondary">Track XP, streaks, missions, rankings, and recent submissions.</p>
          <div className="flex justify-center gap-3">
            <Link href="/login" className="castra-btn-primary">Sign In</Link>
            <Link href="/register" className="castra-btn-secondary">Create Account</Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 space-y-7">
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="castra-card h-28 animate-pulse bg-elevated/60" />
            ))}
          </div>
        ) : data ? (
          <>
            {/* Welcome Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-ink-muted mb-1">
                  {data.user.playerCode} · Player Dashboard
                </p>
                <h1 className="font-editorial text-3xl sm:text-4xl text-ink">
                  Welcome back, {data.user.username}
                </h1>
              </div>
              <div className="flex items-center gap-2.5">
                <Link href="/practice" className="castra-btn-primary">
                  <Code2 className="h-4 w-4" /> Solve a Challenge
                </Link>
                <Link href="/battles" className="castra-btn-secondary">
                  Enter Battle
                </Link>
              </div>
            </div>

            {/* Announcements */}
            {data.announcements?.length > 0 && (
              <div className="rounded-md border border-border bg-elevated/70 px-4 py-3 flex items-start gap-3">
                <Sparkles className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                <div className="text-sm">
                  <span className="font-medium text-ink">{data.announcements[0].title}: </span>
                  <span className="text-ink-secondary">{data.announcements[0].body}</span>
                </div>
              </div>
            )}

            {/* Primary KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="castra-card p-5">
                <div className="flex items-center justify-between text-xs text-ink-muted mb-2">
                  <span>Level & Total XP</span>
                  <TrendingUp className="h-4 w-4 text-accent" />
                </div>
                <p className="font-editorial text-3xl text-ink">Lvl {data.stats.level}</p>
                <p className="text-xs text-ink-secondary mt-1">
                  {formatNumber(data.stats.totalXp)} XP · {data.stats.levelTitle}
                </p>
                <div className="mt-3 h-1.5 w-full rounded-full bg-elevated overflow-hidden">
                  <div
                    className="h-full rounded-full bg-accent transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        data.stats.nextLevelXp > data.stats.currentLevelMinXp
                          ? Math.round(
                              ((data.stats.totalXp - data.stats.currentLevelMinXp) /
                                (data.stats.nextLevelXp - data.stats.currentLevelMinXp)) *
                                100
                            )
                          : 100
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div className="castra-card p-5">
                <div className="flex items-center justify-between text-xs text-ink-muted mb-2">
                  <span>Virtual Wallet</span>
                  <Wallet className="h-4 w-4 text-sage" />
                </div>
                <p className="font-editorial text-3xl text-ink">{formatMoney(data.stats.walletBalance)}</p>
                <Link href="/wallet" className="text-xs text-accent-text hover:underline mt-1 inline-block">
                  View ledger & history →
                </Link>
              </div>

              <div className="castra-card p-5">
                <div className="flex items-center justify-between text-xs text-ink-muted mb-2">
                  <span>Global / Weekly Rank</span>
                  <Trophy className="h-4 w-4 text-amber" />
                </div>
                <p className="font-editorial text-3xl text-ink">
                  {data.stats.globalRank ? `#${data.stats.globalRank}` : "Unranked"}
                </p>
                <p className="text-xs text-ink-secondary mt-1">
                  Weekly: {data.stats.weeklyRank ? `#${data.stats.weeklyRank}` : "—"} · {data.stats.battleWins} battle wins
                </p>
              </div>

              <div className="castra-card p-5">
                <div className="flex items-center justify-between text-xs text-ink-muted mb-2">
                  <span>Solved & Streak</span>
                  <Flame className="h-4 w-4 text-accent" />
                </div>
                <p className="font-editorial text-3xl text-ink">{data.stats.challengesCompleted}</p>
                <p className="text-xs text-ink-secondary mt-1">
                  {data.stats.currentStreak}-day streak · {data.stats.accuracy}% accuracy
                </p>
              </div>
            </div>

            {/* Charts & Language Proficiency */}
            <div className="grid lg:grid-cols-12 gap-6">
              <div className="castra-card p-6 lg:col-span-7">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="text-base font-semibold text-ink">7-Day XP Momentum</h2>
                    <p className="text-xs text-ink-muted">Verified XP credited from database transactions</p>
                  </div>
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.xpChart}>
                      <defs>
                        <linearGradient id="xpFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#C96442" stopOpacity={0.28} />
                          <stop offset="95%" stopColor="#C96442" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 12, fill: "var(--ink-muted)" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 12, fill: "var(--ink-muted)" }} axisLine={false} tickLine={false} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{
                          background: "var(--surface)",
                          border: "1px solid var(--border)",
                          borderRadius: 10,
                          fontSize: 12,
                        }}
                      />
                      <Area type="monotone" dataKey="xp" stroke="#C96442" strokeWidth={2} fill="url(#xpFill)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="castra-card p-6 lg:col-span-5 space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-ink">Language Proficiency</h2>
                  <p className="text-xs text-ink-muted">Unique solved challenges across all 8 tracks</p>
                </div>
                <div className="space-y-2.5">
                  {data.languageStats.map((l: any) => {
                    const pct = Math.min(100, l.solved * 25);
                    return (
                      <div key={l.slug} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-ink">{l.name}</span>
                          <span className="font-mono text-ink-muted">{l.solved} solved</span>
                        </div>
                        <div className="h-2 rounded-full bg-elevated overflow-hidden">
                          <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: l.color }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Missions + Recommended + Active Competitions */}
            <div className="grid lg:grid-cols-3 gap-6">
              <div className="castra-card p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                    <Target className="h-4 w-4 text-accent" /> Daily Missions
                  </h2>
                  <Link href="/missions" className="text-xs text-accent-text hover:underline">All</Link>
                </div>
                <div className="space-y-3">
                  {data.dailyMissions.map((m: any) => (
                    <div key={m.id} className="rounded-sm border border-border bg-elevated/40 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-ink">{m.title}</p>
                        <span className="font-mono text-[11px] text-accent-text">+{m.xpReward} XP</span>
                      </div>
                      <p className="text-xs text-ink-muted mt-0.5">{m.description}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-surface overflow-hidden">
                          <div
                            className="h-full rounded-full bg-sage"
                            style={{ width: `${Math.min(100, Math.round((m.progress / m.targetValue) * 100))}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] text-ink-muted">
                          {m.progress}/{m.targetValue}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="castra-card p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                    <Code2 className="h-4 w-4 text-accent" /> Recommended
                  </h2>
                  <Link href="/practice" className="text-xs text-accent-text hover:underline">Arena</Link>
                </div>
                <div className="space-y-2.5">
                  {data.recommended.length === 0 ? (
                    <p className="text-sm text-ink-muted">You solved every recommended challenge!</p>
                  ) : (
                    data.recommended.map((c: any) => (
                      <Link
                        key={c.id}
                        href={`/practice/${c.id}`}
                        className="flex items-center justify-between rounded-sm border border-border p-3 hover:border-border-strong hover:bg-elevated/40 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink truncate">{c.title}</p>
                          <p className="text-[11px] text-ink-muted font-mono mt-0.5">
                            {c.code} · {c.language.name} · +{c.xpReward} XP
                          </p>
                        </div>
                        <DifficultyBadge difficulty={c.difficulty} />
                      </Link>
                    ))
                  )}
                </div>
              </div>

              <div className="castra-card p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-amber" /> Active Competitions
                  </h2>
                  <Link href="/competitions" className="text-xs text-accent-text hover:underline">View</Link>
                </div>
                <div className="space-y-2.5">
                  {data.activeCompetitions.map((comp: any) => (
                    <Link
                      key={comp.id}
                      href={`/competitions/${comp.slug}`}
                      className="block rounded-sm border border-border p-3 hover:border-border-strong transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-ink truncate">{comp.title}</p>
                        <StatusBadge status={comp.status} />
                      </div>
                      <p className="text-xs text-ink-muted mt-1">
                        {comp._count.participants} registered · Prize {formatMoney(comp.prizePoolMoney)}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Activity + Achievements */}
            <div className="grid lg:grid-cols-12 gap-6">
              <div className="castra-card p-6 lg:col-span-8">
                <h2 className="text-base font-semibold text-ink mb-4">Recent Submissions</h2>
                {data.recentActivity.length === 0 ? (
                  <div className="py-8 text-center">
                    <p className="text-sm text-ink-muted mb-3">No submissions yet. Start solving to populate your feed.</p>
                    <Link href="/practice" className="castra-btn-primary text-xs">
                      Open Practice Arena <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {data.recentActivity.map((s: any) => (
                      <Link
                        key={s.id}
                        href={`/practice/${s.challenge.id}`}
                        className="flex items-center justify-between py-3 hover:bg-elevated/40 px-2 rounded-sm transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <CheckCircle2 className={`h-4 w-4 shrink-0 ${s.status === "ACCEPTED" ? "text-sage" : "text-ink-muted"}`} />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-ink truncate">{s.challenge.title}</p>
                            <p className="text-xs text-ink-muted font-mono">
                              {s.challenge.code} · {s.languageSlug.toUpperCase()} · {s.executionTimeMs} ms
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <StatusBadge status={s.status} />
                          <span className="text-xs text-ink-muted hidden sm:inline">{timeAgo(s.createdAt)}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="castra-card p-6 lg:col-span-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                    <Award className="h-4 w-4 text-accent" /> Recent Badges
                  </h2>
                  <Link href="/achievements" className="text-xs text-accent-text hover:underline">All</Link>
                </div>
                {data.recentAchievements.length === 0 ? (
                  <p className="text-sm text-ink-muted">Complete your first challenge to unlock <strong>First Blood</strong>.</p>
                ) : (
                  <div className="space-y-2.5">
                    {data.recentAchievements.map((a: any) => (
                      <div key={a.id} className="flex items-center gap-3 rounded-sm border border-border p-3 bg-elevated/40">
                        <span
                          className="h-8 w-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                          style={{ backgroundColor: a.badgeColor }}
                        >
                          ★
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink truncate">{a.title}</p>
                          <p className="text-xs text-ink-muted">+{a.xpReward} XP</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        ) : null}
      </div>
    </AppShell>
  );
}
