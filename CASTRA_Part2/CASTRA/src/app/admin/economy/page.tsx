"use client";

import React, { useEffect, useState } from "react";
import { Save, Megaphone, Calendar } from "lucide-react";
import { AppShell, DifficultyBadge } from "@/components/AppShell";
import { useApp } from "@/components/Providers";
import { formatMoney } from "@/lib/utils";

export default function AdminEconomyPage() {
  const { toast } = useApp();
  const [data, setData] = useState<any>(null);
  const [rewards, setRewards] = useState<Record<string, { xpReward: number; moneyReward: number }>>({});
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");

  const load = () => {
    fetch("/api/admin/economy").then((r) => r.json()).then((d) => {
      setData(d);
      const map: Record<string, { xpReward: number; moneyReward: number }> = {};
      (d.rewardConfigs || []).forEach((rc: any) => {
        map[rc.difficulty] = { xpReward: rc.xpReward, moneyReward: rc.moneyReward };
      });
      setRewards(map);
    });
  };

  useEffect(() => {
    load();
  }, []);

  async function saveReward(diff: string) {
    const r = rewards[diff];
    const res = await fetch("/api/admin/economy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "updateReward", difficulty: diff, xpReward: r.xpReward, moneyReward: r.moneyReward }),
    });
    if (res.ok) toast({ type: "success", title: `${diff} reward config saved` });
  }

  async function postAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/economy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "createAnnouncement", title: annTitle, body: annBody, level: "INFO" }),
    });
    if (res.ok) {
      toast({ type: "success", title: "Announcement published" });
      setAnnTitle("");
      setAnnBody("");
      load();
    }
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-accent-text mb-1">Game Master</p>
          <h1 className="font-editorial text-3xl text-ink">Economy, Seasons & Announcements</h1>
        </div>

        <div className="castra-card p-6 space-y-4">
          <h2 className="text-base font-semibold text-ink">Configurable Difficulty Rewards</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {data?.rewardConfigs?.map((rc: any) => (
              <div key={rc.difficulty} className="rounded-sm border border-border p-4 space-y-3 bg-elevated/40">
                <DifficultyBadge difficulty={rc.difficulty} />
                <div>
                  <label className="castra-label">XP Reward</label>
                  <input
                    type="number"
                    className="castra-input font-mono text-xs"
                    value={rewards[rc.difficulty]?.xpReward ?? rc.xpReward}
                    onChange={(e) => setRewards((p) => ({ ...p, [rc.difficulty]: { ...p[rc.difficulty], xpReward: Number(e.target.value) } }))}
                  />
                </div>
                <div>
                  <label className="castra-label">Virtual Money ($)</label>
                  <input
                    type="number"
                    className="castra-input font-mono text-xs"
                    value={rewards[rc.difficulty]?.moneyReward ?? rc.moneyReward}
                    onChange={(e) => setRewards((p) => ({ ...p, [rc.difficulty]: { ...p[rc.difficulty], moneyReward: Number(e.target.value) } }))}
                  />
                </div>
                <button onClick={() => saveReward(rc.difficulty)} className="castra-btn-primary w-full text-xs py-1.5">
                  <Save className="h-3.5 w-3.5" /> Save
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="castra-card p-6 space-y-4">
            <h2 className="text-base font-semibold text-ink flex items-center gap-2"><Megaphone className="h-4 w-4 text-accent" /> Post Announcement</h2>
            <form onSubmit={postAnnouncement} className="space-y-3">
              <input className="castra-input" placeholder="Announcement headline" value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} required />
              <textarea className="castra-input h-20" placeholder="Announcement message..." value={annBody} onChange={(e) => setAnnBody(e.target.value)} required />
              <button type="submit" className="castra-btn-primary text-xs">Publish Announcement</button>
            </form>
            <div className="divide-y divide-border pt-2">
              {data?.announcements?.map((a: any) => (
                <div key={a.id} className="py-2.5 text-xs">
                  <p className="font-semibold text-ink">{a.title}</p>
                  <p className="text-ink-muted">{a.body}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="castra-card p-6 space-y-4">
            <h2 className="text-base font-semibold text-ink flex items-center gap-2"><Calendar className="h-4 w-4 text-accent" /> Seasons</h2>
            <div className="space-y-2.5">
              {data?.seasons?.map((s: any) => (
                <div key={s.id} className="rounded-sm border border-border p-3.5 text-xs">
                  <div className="flex justify-between font-medium text-ink">
                    <span>{s.name}</span>
                    <span className="castra-badge bg-sage-soft text-sage">{s.status}</span>
                  </div>
                  <p className="text-ink-muted mt-1">{new Date(s.startsAt).toLocaleDateString()} — {new Date(s.endsAt).toLocaleDateString()}</p>
                </div>
              ))}
            </div>

            <h3 className="text-sm font-semibold text-ink pt-3 border-t border-border">Recent Ledger Credits</h3>
            <div className="divide-y divide-border">
              {data?.walletTransactions?.slice(0, 8).map((t: any) => (
                <div key={t.id} className="py-2 flex justify-between text-xs">
                  <span className="text-ink-secondary">{t.user.username} · {t.source}</span>
                  <span className="font-mono text-sage">+{formatMoney(t.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
