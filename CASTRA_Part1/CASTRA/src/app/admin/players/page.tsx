"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Search, Shield, Ban, CheckCircle2 } from "lucide-react";
import { AppShell, StatusBadge } from "@/components/AppShell";
import { useApp } from "@/components/Providers";
import { formatMoney } from "@/lib/utils";

export default function AdminPlayersPage() {
  const { toast } = useApp();
  const [players, setPlayers] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(() => {
    fetch(`/api/admin/players?q=${encodeURIComponent(q)}`).then(async (r) => {
      if (!r.ok) {
        setError("Game Master privileges required.");
        return;
      }
      const d = await r.json();
      setPlayers(d.players || []);
    });
  }, [q]);

  useEffect(() => {
    const t = setTimeout(load, 150);
    return () => clearTimeout(t);
  }, [load]);

  async function updatePlayer(userId: string, body: Record<string, string>) {
    const res = await fetch("/api/admin/players", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...body }),
    });
    const d = await res.json();
    if (!res.ok) toast({ type: "error", title: "Update failed", message: d.error });
    else {
      toast({ type: "success", title: `Updated ${d.player.username}` });
      load();
    }
  }

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-accent-text mb-1">Game Master</p>
            <h1 className="font-editorial text-3xl text-ink">Player Management</h1>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 text-ink-muted absolute left-3 top-2.5" />
            <input className="castra-input pl-9" placeholder="Search username, email, ID..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>

        {error ? (
          <div className="castra-card p-10 text-center text-sm text-crimson">{error}</div>
        ) : (
          <div className="castra-card overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-border bg-elevated/60 text-[11px] uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="py-3 px-4">Player</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">XP / Wallet</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {players.map((p) => (
                  <tr key={p.id} className="hover:bg-elevated/40">
                    <td className="py-3 px-4">
                      <Link href={`/profile/${p.username}`} className="font-medium text-ink hover:text-accent-text">{p.username}</Link>
                      <p className="font-mono text-[10px] text-ink-muted">{p.playerCode}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-ink-secondary">{p.email}</td>
                    <td className="py-3 px-4"><span className="castra-badge bg-elevated font-mono text-[11px]">{p.role}</span></td>
                    <td className="py-3 px-4"><StatusBadge status={p.status} /></td>
                    <td className="py-3 px-4 text-right font-mono text-xs">
                      {p.profile?.totalXp ?? 0} XP · {formatMoney(p.profile?.walletBalance ?? 0)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          onClick={() => updatePlayer(p.id, { role: p.role === "GAME_MASTER" ? "PLAYER" : "GAME_MASTER" })}
                          className="castra-btn-secondary text-[11px] py-1 px-2"
                        >
                          <Shield className="h-3 w-3" /> {p.role === "GAME_MASTER" ? "Demote" : "Make GM"}
                        </button>
                        {p.status === "ACTIVE" ? (
                          <button onClick={() => updatePlayer(p.id, { status: "SUSPENDED" })} className="castra-btn-secondary text-[11px] py-1 px-2 text-crimson">
                            <Ban className="h-3 w-3" /> Suspend
                          </button>
                        ) : (
                          <button onClick={() => updatePlayer(p.id, { status: "ACTIVE" })} className="castra-btn-secondary text-[11px] py-1 px-2 text-sage">
                            <CheckCircle2 className="h-3 w-3" /> Restore
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
