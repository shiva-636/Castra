"use client";

import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { AppShell, StatusBadge } from "@/components/AppShell";
import { useApp } from "@/components/Providers";
import { formatMoney } from "@/lib/utils";

export default function AdminCompetitionsPage() {
  const { toast } = useApp();
  const [competitions, setCompetitions] = useState<any[]>([]);
  const [challenges, setChallenges] = useState<any[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const load = () => {
    fetch("/api/admin/competitions").then((r) => r.json()).then((d) => {
      setCompetitions(d.competitions || []);
      setChallenges(d.challenges || []);
    });
  };

  useEffect(() => {
    load();
  }, []);

  async function createComp(e: React.FormEvent) {
    e.preventDefault();
    const startsAt = new Date().toISOString();
    const endsAt = new Date(Date.now() + 7 * 86400000).toISOString();
    const res = await fetch("/api/admin/competitions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description, startsAt, endsAt, challengeIds: selectedIds }),
    });
    if (res.ok) {
      toast({ type: "success", title: "Competition created" });
      setTitle("");
      setDescription("");
      setSelectedIds([]);
      load();
    }
  }

  async function setStatus(id: string, status: string) {
    await fetch("/api/admin/competitions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    toast({ type: "success", title: `Status set to ${status}` });
    load();
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-accent-text mb-1">Game Master</p>
          <h1 className="font-editorial text-3xl text-ink">Competition Management</h1>
        </div>

        <form onSubmit={createComp} className="castra-card p-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <input className="castra-input" placeholder="Competition title" value={title} onChange={(e) => setTitle(e.target.value)} required />
            <input className="castra-input" placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} required />
          </div>
          <div className="flex flex-wrap gap-2">
            {challenges.slice(0, 10).map((c) => {
              const active = selectedIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedIds((prev) => active ? prev.filter((x) => x !== c.id) : [...prev, c.id])}
                  className={`castra-badge border ${active ? "bg-accent text-white border-accent" : "bg-surface border-border text-ink-secondary"}`}
                >
                  {c.code}
                </button>
              );
            })}
          </div>
          <button type="submit" className="castra-btn-primary text-xs"><Plus className="h-4 w-4" /> Create Competition</button>
        </form>

        <div className="space-y-3">
          {competitions.map((c) => (
            <div key={c.id} className="castra-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <StatusBadge status={c.status} />
                  <span className="font-mono text-xs text-ink-muted">{c._count.participants} competitors · {formatMoney(c.prizePoolMoney)}</span>
                </div>
                <p className="font-semibold text-ink">{c.title}</p>
              </div>
              <div className="flex gap-2">
                {c.status !== "ACTIVE" && <button onClick={() => setStatus(c.id, "ACTIVE")} className="castra-btn-primary text-xs py-1.5">Set Active</button>}
                {c.status !== "ENDED" && <button onClick={() => setStatus(c.id, "ENDED")} className="castra-btn-secondary text-xs py-1.5">End</button>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
