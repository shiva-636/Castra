"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Swords, Plus, Users, Clock, ArrowRight, Mail } from "lucide-react";
import { AppShell, DifficultyBadge, StatusBadge } from "@/components/AppShell";
import { useApp } from "@/components/Providers";
import { formatMoney } from "@/lib/utils";

export default function BattlesPage() {
  const router = useRouter();
  const { toast } = useApp();
  const [battles, setBattles] = useState<any[]>([]);
  const [invites, setInvites] = useState<any[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    title: "Evening Python Duel",
    mode: "DUEL",
    visibility: "PUBLIC",
    languageSlug: "python",
    difficulty: "EASY",
    durationSeconds: 900,
    challengeCount: 1,
  });

  function load() {
    fetch("/api/battles")
      .then((r) => r.json())
      .then((d) => {
        setBattles(d.battles || []);
        setInvites(d.invites || []);
      });
  }

  useEffect(() => {
    load();
  }, []);

  async function createBattle(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/battles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.status === 401) {
      toast({ type: "error", title: "Sign in required", message: "Please sign in to create a battle room." });
      return;
    }
    const d = await res.json();
    if (!res.ok) {
      toast({ type: "error", title: "Failed", message: d.error });
      return;
    }
    toast({ type: "success", title: "Battle room created!" });
    router.push(`/battles/${d.battle.id}`);
  }

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-ink-muted mb-1">Battle Arena</p>
            <h1 className="font-editorial text-3xl sm:text-4xl text-ink">Head-to-head coding battles</h1>
            <p className="text-sm text-ink-secondary mt-1">Synchronized timers, real-time WebSocket scoreboards, and verified winner payouts.</p>
          </div>
          <button onClick={() => setShowCreate((s) => !s)} className="castra-btn-primary">
            <Plus className="h-4 w-4" /> Create Battle Room
          </button>
        </div>

        {invites.length > 0 && (
          <div className="castra-card p-5 border-accent/30 bg-accent-soft/40 space-y-3">
            <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
              <Mail className="h-4 w-4 text-accent" /> Pending Battle Invites
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {invites.map((inv) => (
                <Link key={inv.id} href={`/battles/${inv.battle.id}`} className="rounded-sm bg-surface border border-border p-3 flex items-center justify-between hover:border-accent">
                  <div>
                    <p className="text-sm font-medium text-ink">{inv.battle.title}</p>
                    <p className="text-xs text-ink-muted">From {inv.sender.username} · {inv.battle.languageSlug.toUpperCase()} · {inv.battle.difficulty}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-accent-text" />
                </Link>
              ))}
            </div>
          </div>
        )}

        {showCreate && (
          <form onSubmit={createBattle} className="castra-card p-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="castra-label">Room Title</label>
              <input className="castra-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div>
              <label className="castra-label">Mode</label>
              <select className="castra-input" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
                <option value="DUEL">1v1 Duel</option>
                <option value="TEAM">Team Battle</option>
                <option value="PRIVATE">Private Match</option>
              </select>
            </div>
            <div>
              <label className="castra-label">Visibility</label>
              <select className="castra-input" value={form.visibility} onChange={(e) => setForm({ ...form, visibility: e.target.value })}>
                <option value="PUBLIC">Public</option>
                <option value="PRIVATE">Private (Invite Only)</option>
              </select>
            </div>
            <div>
              <label className="castra-label">Language</label>
              <select className="castra-input" value={form.languageSlug} onChange={(e) => setForm({ ...form, languageSlug: e.target.value })}>
                {["python", "javascript", "c", "cpp", "java", "sql", "html", "css"].map((l) => (
                  <option key={l} value={l}>{l.toUpperCase()}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="castra-label">Difficulty</label>
              <select className="castra-input" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
                <option value="EXPERT">Expert</option>
              </select>
            </div>
            <div>
              <label className="castra-label">Duration (mins)</label>
              <input
                type="number"
                className="castra-input"
                min={3}
                max={120}
                value={Math.round(form.durationSeconds / 60)}
                onChange={(e) => setForm({ ...form, durationSeconds: Number(e.target.value) * 60 })}
              />
            </div>
            <div className="flex items-end">
              <button type="submit" className="castra-btn-primary w-full">Launch Room</button>
            </div>
          </form>
        )}

        {battles.length === 0 ? (
          <div className="castra-card p-12 text-center space-y-3">
            <Swords className="h-8 w-8 text-ink-muted mx-auto" />
            <p className="text-base font-medium text-ink">No battle rooms yet</p>
            <p className="text-sm text-ink-secondary">Create the first public duel or invite a friend to compete live.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {battles.map((b) => (
              <Link key={b.id} href={`/battles/${b.id}`} className="castra-card-hover p-5 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-xs text-ink-muted">{b.code}</span>
                    <StatusBadge status={b.status} />
                  </div>
                  <h2 className="font-editorial text-xl text-ink">{b.title}</h2>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <DifficultyBadge difficulty={b.difficulty} />
                    <span className="castra-badge bg-elevated text-ink-secondary font-mono">{b.languageSlug.toUpperCase()}</span>
                    <span className="castra-badge bg-elevated text-ink-secondary">{b.mode}</span>
                  </div>
                </div>
                <div className="pt-3 border-t border-border flex items-center justify-between text-xs text-ink-muted">
                  <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {b.participants.length}/{b.maxPlayers}</span>
                  <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {Math.round(b.durationSeconds / 60)}m</span>
                  <span className="font-mono text-accent-text">+{b.rewardXp} XP · {formatMoney(b.rewardMoney)}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
