"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Trophy, CheckCircle2 } from "lucide-react";
import { AppShell, DifficultyBadge, StatusBadge } from "@/components/AppShell";
import { useApp } from "@/components/Providers";
import { formatMoney } from "@/lib/utils";

export default function CompetitionDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { toast } = useApp();
  const [comp, setComp] = useState<any>(null);
  const [registered, setRegistered] = useState(false);

  const load = useCallback(() => {
    fetch(`/api/competitions/${slug}`)
      .then((r) => r.json())
      .then((d) => {
        setComp(d.competition);
        setRegistered(Boolean(d.isRegistered));
      });
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  async function register() {
    const res = await fetch(`/api/competitions/${slug}`, { method: "POST" });
    if (res.status === 401) {
      toast({ type: "error", title: "Sign in required" });
      return;
    }
    const d = await res.json();
    if (!res.ok) toast({ type: "error", title: "Failed", message: d.error });
    else {
      toast({ type: "success", title: "Registered for competition!" });
      load();
    }
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        <Link href="/competitions" className="inline-flex items-center gap-1.5 text-sm text-ink-secondary hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> All Competitions
        </Link>

        {!comp ? (
          <div className="castra-card h-64 animate-pulse bg-elevated/60" />
        ) : (
          <>
            <div className="castra-card p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <StatusBadge status={comp.status} />
                <h1 className="font-editorial text-3xl sm:text-4xl text-ink">{comp.title}</h1>
                <p className="text-sm text-ink-secondary leading-relaxed">{comp.description}</p>
                <p className="text-xs font-mono text-ink-muted">
                  Prize Pool: {formatMoney(comp.prizePoolMoney)} + {comp.prizePoolXp} XP · {comp.participants.length} registered
                </p>
              </div>
              {registered ? (
                <span className="castra-badge bg-sage-soft text-sage px-4 py-2 text-sm">
                  <CheckCircle2 className="h-4 w-4" /> Registered
                </span>
              ) : (
                <button onClick={register} disabled={comp.status === "ENDED"} className="castra-btn-primary shrink-0">
                  <Trophy className="h-4 w-4" /> Register Now
                </button>
              )}
            </div>

            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 castra-card p-6 space-y-3">
                <h2 className="text-base font-semibold text-ink">Challenge Set</h2>
                {comp.challenges.map((cc: any) => (
                  <Link
                    key={cc.id}
                    href={`/practice/${cc.challenge.id}?competitionId=${comp.id}`}
                    className="flex items-center justify-between rounded-sm border border-border p-3.5 hover:border-accent transition-colors"
                  >
                    <div>
                      <p className="text-sm font-medium text-ink">{cc.challenge.title}</p>
                      <p className="text-xs font-mono text-ink-muted">{cc.challenge.code} · {cc.challenge.language.name} · {cc.points} pts</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <DifficultyBadge difficulty={cc.challenge.difficulty} />
                      <ArrowRight className="h-4 w-4 text-ink-muted" />
                    </div>
                  </Link>
                ))}
              </div>

              <div className="lg:col-span-6 castra-card p-6 space-y-3">
                <h2 className="text-base font-semibold text-ink">Competition Standings</h2>
                {comp.participants.length === 0 ? (
                  <p className="text-sm text-ink-muted">No competitors yet. Be the first to register!</p>
                ) : (
                  <div className="divide-y divide-border">
                    {comp.participants.map((p: any, i: number) => (
                      <div key={p.id} className="py-2.5 flex items-center justify-between text-sm">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs text-ink-muted w-6">#{i + 1}</span>
                          <Link href={`/profile/${p.user.username}`} className="font-medium text-ink hover:text-accent-text">
                            {p.user.username}
                          </Link>
                        </div>
                        <span className="font-mono text-xs text-accent-text font-semibold">{Math.round(p.score)} pts · {p.solvedCount} solved</span>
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
