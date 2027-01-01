"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Clock, Crown, Play, UserPlus, ArrowRight } from "lucide-react";
import { AppShell, DifficultyBadge, StatusBadge } from "@/components/AppShell";
import { useApp } from "@/components/Providers";
import { formatMoney } from "@/lib/utils";

export default function BattleRoomPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useApp();
  const [battle, setBattle] = useState<any>(null);
  const [isParticipant, setIsParticipant] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  const load = useCallback(() => {
    fetch(`/api/battles/${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.battle) {
          setBattle(d.battle);
          setIsParticipant(Boolean(d.isParticipant));
        }
      });
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // Real-time WebSocket subscription for live scoreboard & status sync
  useEffect(() => {
    if (!battle?.id) return;
    const proto = window.location.protocol === "https:" ? "wss" : "ws";
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(`${proto}://${window.location.host}/api/ws`);
      ws.onopen = () => {
        ws?.send(JSON.stringify({ type: "join", room: `battle:${battle.id}` }));
      };
      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.event === "battle:scoreboard" || msg.event === "battle:update" || msg.event === "battle:started" || msg.event === "battle:completed") {
            load();
          }
        } catch {
          // ignore
        }
      };
    } catch {
      // ignore
    }
    return () => ws?.close();
  }, [battle?.id, load]);

  // Synchronized countdown
  useEffect(() => {
    if (!battle?.endsAt || battle.status !== "ACTIVE") {
      setTimeLeft(null);
      return;
    }
    const tick = () => {
      const rem = Math.max(0, Math.floor((new Date(battle.endsAt).getTime() - Date.now()) / 1000));
      setTimeLeft(rem);
      if (rem === 0) load();
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [battle?.endsAt, battle?.status, load]);

  async function sendAction(action: string, extra?: Record<string, unknown>) {
    const res = await fetch(`/api/battles/${battle.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...extra }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast({ type: "error", title: "Action failed", message: d.error });
      return;
    }
    toast({ type: "success", title: `Battle updated (${action})` });
    setInviteName("");
    load();
  }

  const formatTimer = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        <Link href="/battles" className="inline-flex items-center gap-1.5 text-sm text-ink-secondary hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Back to Battle Arena
        </Link>

        {!battle ? (
          <div className="castra-card h-64 animate-pulse bg-elevated/60" />
        ) : (
          <>
            <div className="castra-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-ink-muted">{battle.code}</span>
                  <StatusBadge status={battle.status} />
                  <DifficultyBadge difficulty={battle.difficulty} />
                  <span className="castra-badge bg-elevated text-ink-secondary font-mono">{battle.languageSlug.toUpperCase()}</span>
                </div>
                <h1 className="font-editorial text-3xl text-ink">{battle.title}</h1>
                <p className="text-xs text-ink-muted font-mono">
                  Invite code: <span className="text-ink select-all">{battle.inviteCode}</span> · Winner Reward: +{battle.rewardXp} XP & {formatMoney(battle.rewardMoney)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {timeLeft !== null && (
                  <div className="rounded-sm border border-accent/40 bg-accent-soft px-4 py-2 font-mono text-lg font-bold text-accent-text flex items-center gap-2">
                    <Clock className="h-4 w-4" /> {formatTimer(timeLeft)}
                  </div>
                )}
                {battle.status === "WAITING" && !isParticipant && (
                  <button onClick={() => sendAction("join")} className="castra-btn-primary">Join Battle</button>
                )}
                {battle.status === "WAITING" && isParticipant && (
                  <button onClick={() => sendAction("start")} className="castra-btn-primary">
                    <Play className="h-4 w-4" /> Start Match
                  </button>
                )}
                {battle.status === "ACTIVE" && (
                  <button onClick={() => sendAction("finish")} className="castra-btn-secondary text-xs">End & Finalize</button>
                )}
              </div>
            </div>

            {battle.status === "COMPLETED" && (
              <div className="castra-card p-5 border-sage/40 bg-sage-soft flex items-center gap-3">
                <Crown className="h-6 w-6 text-sage shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-ink">
                    {battle.winner ? `Winner: ${battle.winner.username}` : "Battle ended in a tie!"}
                  </p>
                  <p className="text-xs text-ink-secondary">Results verified and rewards atomically distributed.</p>
                </div>
              </div>
            )}

            <div className="grid lg:grid-cols-12 gap-6">
              {/* Live Scoreboard */}
              <div className="lg:col-span-7 castra-card p-6 space-y-4">
                <h2 className="text-base font-semibold text-ink">Live Scoreboard</h2>
                <div className="divide-y divide-border">
                  {battle.participants.map((p: any, idx: number) => (
                    <div key={p.id} className="py-3 flex items-center justify-between text-sm">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs text-ink-muted w-6">#{idx + 1}</span>
                        <div>
                          <p className="font-medium text-ink">{p.user.username} {battle.mode === "TEAM" && <span className="castra-badge bg-elevated ml-1">Team {p.team}</span>}</p>
                          <p className="text-[11px] font-mono text-ink-muted">{p.user.playerCode} · {p.solvedCount} solved</p>
                        </div>
                      </div>
                      <div className="text-right font-mono">
                        <p className="font-semibold text-accent-text">{Math.round(p.score)} pts</p>
                        <p className="text-[11px] text-ink-muted">{Math.round(p.totalTimeMs / 1000)}s</p>
                      </div>
                    </div>
                  ))}
                </div>

                {battle.status === "WAITING" && (
                  <div className="pt-4 border-t border-border flex gap-2">
                    <input
                      className="castra-input text-xs"
                      placeholder="Invite player by username..."
                      value={inviteName}
                      onChange={(e) => setInviteName(e.target.value)}
                    />
                    <button onClick={() => sendAction("invite", { username: inviteName })} className="castra-btn-secondary text-xs shrink-0">
                      <UserPlus className="h-3.5 w-3.5" /> Invite
                    </button>
                  </div>
                )}
              </div>

              {/* Assigned Challenges */}
              <div className="lg:col-span-5 castra-card p-6 space-y-4">
                <h2 className="text-base font-semibold text-ink">Battle Challenges</h2>
                <div className="space-y-2.5">
                  {battle.challenges.map((bc: any) => (
                    <Link
                      key={bc.id}
                      href={battle.status === "ACTIVE" ? `/practice/${bc.challenge.id}?battleId=${battle.id}` : "#"}
                      className={`block rounded-sm border border-border p-3.5 ${battle.status === "ACTIVE" ? "hover:border-accent hover:bg-accent-soft/30" : "opacity-65 cursor-not-allowed"}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs text-ink-muted">{bc.challenge.code}</span>
                        <span className="font-mono text-xs text-accent-text">{bc.points} pts</span>
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <p className="text-sm font-medium text-ink">{bc.challenge.title}</p>
                        {battle.status === "ACTIVE" && <ArrowRight className="h-4 w-4 text-accent-text" />}
                      </div>
                    </Link>
                  ))}
                </div>
                {battle.status === "WAITING" && (
                  <p className="text-xs text-ink-muted">Challenges unlock in the coding workspace once the match begins.</p>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
