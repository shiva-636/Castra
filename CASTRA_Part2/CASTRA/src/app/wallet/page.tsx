"use client";

import React, { useEffect, useState } from "react";
import { Wallet, TrendingUp, ShieldCheck } from "lucide-react";
import { AppShell, DifficultyBadge } from "@/components/AppShell";
import { formatMoney, formatNumber, timeAgo } from "@/lib/utils";

export default function WalletPage() {
  const [data, setData] = useState<any>(null);
  const [unauth, setUnauth] = useState(false);

  useEffect(() => {
    fetch("/api/wallet").then(async (r) => {
      if (r.status === 401) {
        setUnauth(true);
        return;
      }
      setData(await r.json());
    });
  }, []);

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-ink-muted mb-1">Virtual Economy</p>
          <h1 className="font-editorial text-3xl sm:text-4xl text-ink">Wallet, XP & Reward Ledger</h1>
          <p className="text-sm text-ink-secondary mt-1 flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-sage" /> All balances are server-computed and protected by atomic idempotency keys.
          </p>
        </div>

        {unauth ? (
          <div className="castra-card p-10 text-center text-sm text-ink-secondary">Sign in to inspect your wallet and XP ledger.</div>
        ) : data ? (
          <>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="castra-card p-5">
                <p className="text-xs text-ink-muted flex items-center gap-1.5"><Wallet className="h-3.5 w-3.5 text-sage" /> Available Balance</p>
                <p className="font-editorial text-4xl text-ink mt-1">{formatMoney(data.wallet?.balance ?? 0)}</p>
              </div>
              <div className="castra-card p-5">
                <p className="text-xs text-ink-muted">Lifetime Earned</p>
                <p className="font-editorial text-4xl text-ink mt-1">{formatMoney(data.wallet?.lifetimeEarned ?? 0)}</p>
              </div>
              <div className="castra-card p-5">
                <p className="text-xs text-ink-muted flex items-center gap-1.5"><TrendingUp className="h-3.5 w-3.5 text-accent" /> Total XP</p>
                <p className="font-editorial text-4xl text-ink mt-1">{formatNumber(data.profile?.totalXp ?? 0)} XP</p>
              </div>
            </div>

            <div className="castra-card p-5">
              <h2 className="text-sm font-semibold text-ink mb-3">Reward Structure (Configured by Game Master)</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {data.rewardConfigs?.map((r: any) => (
                  <div key={r.id} className="rounded-sm border border-border bg-elevated/40 p-3 space-y-1">
                    <DifficultyBadge difficulty={r.difficulty} />
                    <p className="font-mono text-sm font-semibold text-ink">{r.xpReward} XP · {formatMoney(r.moneyReward)}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="castra-card p-6 space-y-3">
                <h2 className="text-base font-semibold text-ink">Wallet Transaction History</h2>
                {data.walletTransactions?.length === 0 ? (
                  <p className="text-sm text-ink-muted">No wallet transactions yet.</p>
                ) : (
                  <div className="divide-y divide-border">
                    {data.walletTransactions.map((t: any) => (
                      <div key={t.id} className="py-3 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-medium text-ink">{t.note}</p>
                          <p className="text-ink-muted font-mono">{t.source} · {timeAgo(t.createdAt)}</p>
                        </div>
                        <div className="text-right font-mono">
                          <p className="font-semibold text-sage">+{formatMoney(t.amount)}</p>
                          <p className="text-[10px] text-ink-muted">Bal {formatMoney(t.balanceAfter)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="castra-card p-6 space-y-3">
                <h2 className="text-base font-semibold text-ink">XP History</h2>
                {data.xpTransactions?.length === 0 ? (
                  <p className="text-sm text-ink-muted">No XP entries yet.</p>
                ) : (
                  <div className="divide-y divide-border">
                    {data.xpTransactions.map((x: any) => (
                      <div key={x.id} className="py-3 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-medium text-ink">{x.note}</p>
                          <p className="text-ink-muted font-mono">{x.source} · {timeAgo(x.createdAt)}</p>
                        </div>
                        <span className="font-mono font-semibold text-accent-text">+{x.amount} XP</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        ) : null}
      </div>
    </AppShell>
  );
}
