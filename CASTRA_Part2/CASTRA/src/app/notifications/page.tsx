"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { timeAgo, cn } from "@/lib/utils";

export default function NotificationsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [unauth, setUnauth] = useState(false);

  const load = () => {
    fetch("/api/notifications").then(async (r) => {
      if (r.status === 401) {
        setUnauth(true);
        return;
      }
      const d = await r.json();
      setItems(d.notifications || []);
    });
  };

  useEffect(() => {
    load();
  }, []);

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    load();
  }

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-ink-muted mb-1">Inbox</p>
            <h1 className="font-editorial text-3xl text-ink">Notifications</h1>
          </div>
          {!unauth && items.some((i) => !i.isRead) && (
            <button onClick={markAllRead} className="castra-btn-secondary text-xs">
              <CheckCheck className="h-4 w-4" /> Mark all read
            </button>
          )}
        </div>

        {unauth ? (
          <div className="castra-card p-10 text-center text-sm text-ink-secondary">Sign in to view notifications.</div>
        ) : items.length === 0 ? (
          <div className="castra-card p-12 text-center space-y-2">
            <Bell className="h-7 w-7 text-ink-muted mx-auto" />
            <p className="text-sm text-ink-secondary">You are all caught up.</p>
          </div>
        ) : (
          <div className="castra-card divide-y divide-border overflow-hidden">
            {items.map((n) => (
              <div key={n.id} className={cn("p-4 flex items-start justify-between gap-4", !n.isRead && "bg-accent-soft/30")}>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-ink">{n.title}</p>
                  <p className="text-xs text-ink-secondary">{n.message}</p>
                  {n.link && <Link href={n.link} className="text-xs text-accent-text hover:underline inline-block pt-1">Open →</Link>}
                </div>
                <span className="text-[11px] text-ink-muted shrink-0">{timeAgo(n.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
