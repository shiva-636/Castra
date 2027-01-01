"use client";

import React, { useEffect, useState } from "react";
import { Target, CheckCircle2, Gift } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/Providers";
import { formatMoney } from "@/lib/utils";

export default function MissionsPage() {
  const { toast } = useApp();
  const [missions, setMissions] = useState<any[]>([]);
  const [unauth, setUnauth] = useState(false);

  const load = () => {
    fetch("/api/missions").then(async (r) => {
      if (r.status === 401) {
        setUnauth(true);
        return;
      }
      const d = await r.json();
      setMissions(d.missions || []);
    });
  };

  useEffect(() => {
    load();
  }, []);

  async function claim(m: any) {
    const res = await fetch("/api/missions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ missionId: m.id, periodKey: m.periodKey }),
    });
    const d = await res.json();
    if (!res.ok) toast({ type: "error", title: "Cannot claim", message: d.error });
    else {
      toast({ type: "success", title: `Claimed +${d.xpAwarded} XP & ${formatMoney(d.moneyAwarded)}` });
      load();
    }
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-ink-muted mb-1">Missions & Daily Goals</p>
          <h1 className="font-editorial text-3xl sm:text-4xl text-ink">Earn bonus XP through consistency</h1>
        </div>

        {unauth ? (
          <div className="castra-card p-10 text-center text-sm text-ink-secondary">Sign in to track and claim mission rewards.</div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {missions.map((m) => {
              const pct = Math.min(100, Math.round((m.progress / m.targetValue) * 100));
              return (
                <div key={m.id} className="castra-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="castra-badge bg-elevated text-ink-muted font-mono mb-1.5">{m.type}</span>
                      <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                        <Target className="h-4 w-4 text-accent" /> {m.title}
                      </h2>
                      <p className="text-xs text-ink-secondary mt-0.5">{m.description}</p>
                    </div>
                    <span className="font-mono text-xs text-accent-text whitespace-nowrap font-semibold">
                      +{m.xpReward} XP · {formatMoney(m.moneyReward)}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-mono text-ink-muted">
                      <span>Progress</span>
                      <span>{m.progress} / {m.targetValue}</span>
                    </div>
                    <div className="h-2 rounded-full bg-elevated overflow-hidden">
                      <div className="h-full rounded-full bg-sage transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  <div className="flex justify-end pt-1">
                    {m.claimed ? (
                      <span className="castra-badge bg-sage-soft text-sage"><CheckCircle2 className="h-3.5 w-3.5" /> Claimed</span>
                    ) : m.completed ? (
                      <button onClick={() => claim(m)} className="castra-btn-primary text-xs py-1.5">
                        <Gift className="h-3.5 w-3.5" /> Claim Reward
                      </button>
                    ) : (
                      <span className="text-xs text-ink-muted">In progress</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
