"use client";

import React, { useEffect, useState } from "react";
import { Award, CheckCircle2, Lock } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { cn, formatMoney } from "@/lib/utils";

export default function AchievementsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [summary, setSummary] = useState<{ total: number; unlocked: number } | null>(null);
  const [unauth, setUnauth] = useState(false);

  useEffect(() => {
    fetch("/api/achievements").then(async (r) => {
      if (r.status === 401) {
        setUnauth(true);
        return;
      }
      const d = await r.json();
      setItems(d.achievements || []);
      setSummary(d.summary || null);
    });
  }, []);

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-ink-muted mb-1">Badges & Honors</p>
            <h1 className="font-editorial text-3xl sm:text-4xl text-ink">Achievements</h1>
          </div>
          {summary && (
            <span className="castra-badge bg-accent-soft text-accent-text px-3 py-1.5 font-mono">
              {summary.unlocked} / {summary.total} unlocked
            </span>
          )}
        </div>

        {unauth ? (
          <div className="castra-card p-10 text-center text-sm text-ink-secondary">Sign in to view your achievement progress.</div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((a) => {
              const pct = Math.min(100, Math.round((a.progress / a.conditionValue) * 100));
              return (
                <div key={a.id} className={cn("castra-card p-5 space-y-3", !a.unlocked && "opacity-75")}>
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className="h-10 w-10 rounded-full flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: a.unlocked ? a.badgeColor : "var(--border-strong)" }}
                    >
                      {a.unlocked ? <Award className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
                    </div>
                    <span className="castra-badge bg-elevated text-ink-muted">{a.category}</span>
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-ink">{a.title}</h2>
                    <p className="text-xs text-ink-secondary mt-0.5">{a.description}</p>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-mono text-ink-muted">
                      <span>{a.progress}/{a.conditionValue}</span>
                      <span>+{a.xpReward} XP · {formatMoney(a.moneyReward)}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-elevated overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: a.badgeColor }} />
                    </div>
                  </div>
                  {a.unlocked && (
                    <p className="text-[11px] text-sage flex items-center gap-1 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Unlocked {a.unlockedAt ? new Date(a.unlockedAt).toLocaleDateString() : ""}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
