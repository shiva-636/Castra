"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Trophy, Users, Calendar, ArrowRight } from "lucide-react";
import { AppShell, StatusBadge } from "@/components/AppShell";
import { formatMoney } from "@/lib/utils";

export default function CompetitionsPage() {
  const [competitions, setCompetitions] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/competitions")
      .then((r) => r.json())
      .then((d) => setCompetitions(d.competitions || []));
  }, []);

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-ink-muted mb-1">Competitions</p>
          <h1 className="font-editorial text-3xl sm:text-4xl text-ink">Scheduled championships & cups</h1>
          <p className="text-sm text-ink-secondary mt-1">Register, solve verified problem sets, and climb official competition standings.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {competitions.map((c) => (
            <Link key={c.id} href={`/competitions/${c.slug}`} className="castra-card-hover p-6 flex flex-col justify-between space-y-5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <StatusBadge status={c.status} />
                  {c.isRegistered && <span className="castra-badge bg-sage-soft text-sage">Registered</span>}
                </div>
                <h2 className="font-editorial text-2xl text-ink">{c.title}</h2>
                <p className="text-sm text-ink-secondary mt-2 leading-relaxed">{c.description}</p>
              </div>
              <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
                <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {c._count.participants} competitors</span>
                <span className="flex items-center gap-1"><Trophy className="h-3.5 w-3.5 text-amber" /> {formatMoney(c.prizePoolMoney)} + {c.prizePoolXp} XP</span>
                <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {new Date(c.startsAt).toLocaleDateString()}</span>
                <span className="text-accent-text font-medium inline-flex items-center gap-1">Details <ArrowRight className="h-3.5 w-3.5" /></span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
