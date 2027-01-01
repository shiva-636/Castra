"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck, Users, FileCode2, Trophy, Coins, Activity, ArrowRight } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { formatMoney, timeAgo } from "@/lib/utils";

export default function AdminOverviewPage() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/overview").then(async (r) => {
      if (!r.ok) {
        setError("Game Master privileges are required to access this console.");
        return;
      }
      setData(await r.json());
    });
  }, []);

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-accent-text mb-1 flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" /> Game Master Console
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl text-ink">Platform Operations</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/challenges" className="castra-btn-primary text-xs">Manage Challenges</Link>
            <Link href="/admin/players" className="castra-btn-secondary text-xs">Players</Link>
            <Link href="/admin/economy" className="castra-btn-secondary text-xs">Economy</Link>
          </div>
        </div>

        {error ? (
          <div className="castra-card p-10 text-center text-sm text-crimson">{error}</div>
        ) : !data ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => <div key={i} className="castra-card h-28 animate-pulse bg-elevated/60" />)}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="castra-card p-5">
                <p className="text-xs text-ink-muted flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> Players</p>
                <p className="font-editorial text-3xl text-ink mt-1">{data.stats.totalPlayers}</p>
                <p className="text-xs text-ink-muted mt-1">{data.stats.suspendedPlayers} suspended</p>
              </div>
              <div className="castra-card p-5">
                <p className="text-xs text-ink-muted flex items-center gap-1.5"><FileCode2 className="h-3.5 w-3.5" /> Challenges</p>
                <p className="font-editorial text-3xl text-ink mt-1">{data.stats.publishedChallenges}</p>
                <p className="text-xs text-ink-muted mt-1">{data.stats.totalChallenges} total authored</p>
              </div>
              <div className="castra-card p-5">
                <p className="text-xs text-ink-muted flex items-center gap-1.5"><Activity className="h-3.5 w-3.5" /> Submissions</p>
                <p className="font-editorial text-3xl text-ink mt-1">{data.stats.totalSubmissions}</p>
                <p className="text-xs text-ink-muted mt-1">{data.stats.acceptanceRate}% acceptance rate</p>
              </div>
              <div className="castra-card p-5">
                <p className="text-xs text-ink-muted flex items-center gap-1.5"><Coins className="h-3.5 w-3.5" /> Distributed</p>
                <p className="font-editorial text-3xl text-ink mt-1">{formatMoney(data.stats.totalMoneyDistributed)}</p>
                <p className="text-xs text-ink-muted mt-1">{data.stats.activeCompetitions} active comps · {data.stats.activeBattles} battles</p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { href: "/admin/players", label: "Player Management", icon: Users },
                { href: "/admin/challenges", label: "Challenge Editor", icon: FileCode2 },
                { href: "/admin/learning", label: "Learning Curriculum", icon: ShieldCheck },
                { href: "/admin/competitions", label: "Competitions", icon: Trophy },
              ].map((q) => {
                const Icon = q.icon;
                return (
                  <Link key={q.href} href={q.href} className="castra-card-hover p-4 flex items-center justify-between text-sm font-medium text-ink">
                    <span className="flex items-center gap-2"><Icon className="h-4 w-4 text-accent" /> {q.label}</span>
                    <ArrowRight className="h-4 w-4 text-ink-muted" />
                  </Link>
                );
              })}
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="castra-card p-6 space-y-3">
                <h2 className="text-base font-semibold text-ink">Recent Audit Logs</h2>
                {data.recentAuditLogs.length === 0 ? (
                  <p className="text-sm text-ink-muted">Administrative actions are recorded here automatically.</p>
                ) : (
                  <div className="divide-y divide-border">
                    {data.recentAuditLogs.map((log: any) => (
                      <div key={log.id} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-mono font-medium text-ink">{log.action}</p>
                          <p className="text-ink-muted">{log.actor?.username ?? "system"} · {log.targetType} ({log.targetId?.slice(0, 8)})</p>
                        </div>
                        <span className="text-ink-muted">{timeAgo(log.createdAt)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="castra-card p-6 space-y-3">
                <h2 className="text-base font-semibold text-ink">High-Value / Flagged Transactions</h2>
                {data.flaggedTransactions.length === 0 ? (
                  <p className="text-sm text-ink-muted">No flagged or large wallet transactions detected.</p>
                ) : (
                  <div className="divide-y divide-border">
                    {data.flaggedTransactions.map((t: any) => (
                      <div key={t.id} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-medium text-ink">{t.user.username} — {t.note}</p>
                          <p className="font-mono text-ink-muted">{t.source} · {timeAgo(t.createdAt)}</p>
                        </div>
                        <span className="font-mono font-semibold text-sage">+{formatMoney(t.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
