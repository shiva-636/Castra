"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Award, Calendar, Flame, Swords, Trophy } from "lucide-react";
import { AppShell, StatusBadge } from "@/components/AppShell";
import { formatMoney, formatNumber } from "@/lib/utils";

export default function ProfilePage() {
  const { username } = useParams<{ username: string }>();
  const [data, setData] = useState<any>(null);
  const [notFoundErr, setNotFoundErr] = useState(false);

  useEffect(() => {
    fetch(`/api/profile/${username}`).then(async (r) => {
      if (!r.ok) {
        setNotFoundErr(true);
        return;
      }
      setData(await r.json());
    });
  }, [username]);

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        {notFoundErr ? (
          <div className="castra-card p-12 text-center text-sm text-ink-secondary">Player profile not found.</div>
        ) : !data ? (
          <div className="castra-card h-64 animate-pulse bg-elevated/60" />
        ) : (
          <>
            <div className="castra-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-6">
              <div className="h-20 w-20 rounded-full bg-accent text-white flex items-center justify-center font-editorial text-3xl shrink-0">
                {data.player.username.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-editorial text-3xl text-ink">{data.player.username}</h1>
                  <span className="castra-badge bg-elevated font-mono text-ink-muted">{data.player.playerCode}</span>
                  <span className="castra-badge bg-accent-soft text-accent-text">Level {data.player.profile?.level ?? 1}</span>
                </div>
                {data.player.bio && <p className="text-sm text-ink-secondary">{data.player.bio}</p>}
                <p className="text-xs text-ink-muted flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" /> Joined {new Date(data.player.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="castra-card p-4">
                <p className="text-xs text-ink-muted">Total XP</p>
                <p className="font-editorial text-2xl text-ink mt-1">{formatNumber(data.player.profile?.totalXp ?? 0)}</p>
              </div>
              <div className="castra-card p-4">
                <p className="text-xs text-ink-muted">Global Rank</p>
                <p className="font-editorial text-2xl text-ink mt-1 flex items-center gap-1">
                  <Trophy className="h-4 w-4 text-amber" /> {data.player.profile?.globalRank ? `#${data.player.profile.globalRank}` : "—"}
                </p>
              </div>
              <div className="castra-card p-4">
                <p className="text-xs text-ink-muted">Challenges Solved</p>
                <p className="font-editorial text-2xl text-ink mt-1">{data.player.profile?.challengesCompleted ?? 0}</p>
              </div>
              <div className="castra-card p-4">
                <p className="text-xs text-ink-muted">Accuracy</p>
                <p className="font-editorial text-2xl text-ink mt-1">{data.player.profile?.accuracy ?? 0}%</p>
              </div>
              <div className="castra-card p-4">
                <p className="text-xs text-ink-muted">Streak / Balance</p>
                <p className="font-editorial text-2xl text-ink mt-1 flex items-center gap-1">
                  <Flame className="h-4 w-4 text-accent" /> {data.player.profile?.currentStreak ?? 0}d
                </p>
                <p className="text-[11px] font-mono text-ink-muted">{formatMoney(data.player.profile?.walletBalance ?? 0)}</p>
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 castra-card p-6 space-y-3">
                <h2 className="text-base font-semibold text-ink">Language Proficiency</h2>
                {data.languageProficiency.map((l: any) => (
                  <div key={l.slug} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-ink">{l.name}</span>
                      <span className="font-mono text-ink-muted">{l.solved} solved</span>
                    </div>
                    <div className="h-2 rounded-full bg-elevated overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${Math.min(100, l.solved * 25)}%`, backgroundColor: l.color }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="lg:col-span-7 space-y-6">
                <div className="castra-card p-6 space-y-3">
                  <h2 className="text-base font-semibold text-ink flex items-center gap-2"><Award className="h-4 w-4 text-accent" /> Unlocked Achievements</h2>
                  {data.player.userAchievements.length === 0 ? (
                    <p className="text-sm text-ink-muted">No achievements unlocked yet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {data.player.userAchievements.map((ua: any) => (
                        <span key={ua.id} className="castra-badge bg-elevated text-ink border-border py-1.5 px-3">
                          ★ {ua.achievement.title}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="castra-card p-6 space-y-3">
                  <h2 className="text-base font-semibold text-ink flex items-center gap-2"><Swords className="h-4 w-4 text-accent" /> Battle History</h2>
                  {data.player.battleParticipations.length === 0 ? (
                    <p className="text-sm text-ink-muted">No battles played yet.</p>
                  ) : (
                    <div className="divide-y divide-border">
                      {data.player.battleParticipations.map((bp: any) => (
                        <Link key={bp.id} href={`/battles/${bp.battle.id}`} className="py-2.5 flex items-center justify-between text-xs hover:bg-elevated/40 px-2 rounded-sm">
                          <div>
                            <p className="font-medium text-ink">{bp.battle.title}</p>
                            <p className="font-mono text-ink-muted">{bp.battle.languageSlug.toUpperCase()} · {Math.round(bp.score)} pts</p>
                          </div>
                          <StatusBadge status={bp.battle.status} />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
