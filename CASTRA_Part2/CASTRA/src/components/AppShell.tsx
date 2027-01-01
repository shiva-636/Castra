"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Code2,
  Swords,
  Trophy,
  BarChart3,
  Target,
  Award,
  Wallet,
  Bell,
  User,
  Settings,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
  Users,
  FileCode2,
  GraduationCap,
  Coins,
} from "lucide-react";
import { CastraLogo } from "./CastraLogo";
import { useApp } from "./Providers";
import { cn, formatMoney } from "@/lib/utils";

interface NavUser {
  id: string;
  username: string;
  playerCode: string;
  role: "PLAYER" | "GAME_MASTER";
  emailVerifiedAt: string | null;
  profile: {
    level: number;
    totalXp: number;
    walletBalance: number;
    currentStreak: number;
  } | null;
}

const MAIN_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/learn", label: "Learning Hub", icon: BookOpen },
  { href: "/practice", label: "Practice Arena", icon: Code2 },
  { href: "/battles", label: "Battle Arena", icon: Swords },
  { href: "/competitions", label: "Competitions", icon: Trophy },
  { href: "/leaderboard", label: "Leaderboard", icon: BarChart3 },
];

const PROGRESS_NAV = [
  { href: "/missions", label: "Missions", icon: Target },
  { href: "/achievements", label: "Achievements", icon: Award },
  { href: "/wallet", label: "Wallet & XP", icon: Wallet },
  { href: "/notifications", label: "Notifications", icon: Bell, badge: true },
];

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: ShieldCheck },
  { href: "/admin/players", label: "Players", icon: Users },
  { href: "/admin/challenges", label: "Challenges", icon: FileCode2 },
  { href: "/admin/learning", label: "Curriculum", icon: GraduationCap },
  { href: "/admin/competitions", label: "Competitions", icon: Trophy },
  { href: "/admin/economy", label: "Economy & Ops", icon: Coins },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme, toast } = useApp();
  const [user, setUser] = useState<NavUser | null>(null);
  const [unread, setUnread] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setUser(d.user);
        setUnread(d.unreadNotifications || 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  // Connect to authenticated WebSocket for live notifications
  useEffect(() => {
    if (!user) return;
    const proto = window.location.protocol === "https:" ? "wss" : "ws";
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(`${proto}://${window.location.host}/api/ws`);
      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.event === "notification" && msg.payload) {
            setUnread((u) => u + 1);
            toast({ type: "info", title: msg.payload.title, message: msg.payload.message });
          }
        } catch {
          // ignore
        }
      };
    } catch {
      // ignore if WS unavailable
    }
    return () => {
      ws?.close();
    };
  }, [user, toast]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/login");
    router.refresh();
  }

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5 border-b border-border/70">
        <Link href={user ? "/dashboard" : "/"} onClick={() => setMobileOpen(false)}>
          <CastraLogo size={26} />
        </Link>
        <button className="lg:hidden text-ink-muted hover:text-ink" onClick={() => setMobileOpen(false)} aria-label="Close navigation">
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div>
          <p className="px-2.5 mb-2 text-[11px] font-medium uppercase tracking-wider text-ink-muted">Arena</p>
          <div className="space-y-0.5">
            {MAIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-sm px-2.5 py-2 text-sm font-medium transition-colors",
                    active ? "bg-accent-soft text-accent-text" : "text-ink-secondary hover:bg-elevated hover:text-ink"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        <div>
          <p className="px-2.5 mb-2 text-[11px] font-medium uppercase tracking-wider text-ink-muted">Progression</p>
          <div className="space-y-0.5">
            {PROGRESS_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center justify-between rounded-sm px-2.5 py-2 text-sm font-medium transition-colors",
                    active ? "bg-accent-soft text-accent-text" : "text-ink-secondary hover:bg-elevated hover:text-ink"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && unread > 0 && (
                    <span className="rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {unread > 9 ? "9+" : unread}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        {user?.role === "GAME_MASTER" && (
          <div>
            <p className="px-2.5 mb-2 text-[11px] font-medium uppercase tracking-wider text-accent-text">Game Master</p>
            <div className="space-y-0.5">
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-sm px-2.5 py-2 text-sm font-medium transition-colors",
                      active ? "bg-accent-soft text-accent-text" : "text-ink-secondary hover:bg-elevated hover:text-ink"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      <div className="border-t border-border/70 p-3 space-y-2">
        {user ? (
          <>
            <Link
              href={`/profile/${user.username}`}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 rounded-sm p-2 hover:bg-elevated transition-colors"
            >
              <div className="h-8 w-8 rounded-full bg-accent-soft text-accent-text flex items-center justify-center font-semibold text-xs shrink-0">
                {user.username.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink truncate">{user.username}</p>
                <p className="text-[11px] text-ink-muted font-mono">
                  Lvl {user.profile?.level ?? 1} · {formatMoney(user.profile?.walletBalance ?? 0)}
                </p>
              </div>
            </Link>
            <div className="flex items-center gap-1">
              <Link href="/settings" className="castra-btn-ghost flex-1 text-xs py-1.5" onClick={() => setMobileOpen(false)}>
                <Settings className="h-3.5 w-3.5" /> Settings
              </Link>
              <button onClick={toggleTheme} className="castra-btn-ghost p-1.5" title="Toggle theme" aria-label="Toggle theme">
                {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </button>
              <button onClick={handleLogout} className="castra-btn-ghost p-1.5 text-crimson hover:bg-crimson-soft" title="Sign out" aria-label="Sign out">
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-2">
            <Link href="/login" className="castra-btn-primary w-full text-xs">
              <User className="h-3.5 w-3.5" /> Sign In
            </Link>
            <button onClick={toggleTheme} className="castra-btn-secondary w-full text-xs">
              {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              {theme === "dark" ? "Light Mode" : "Dark Mode"}
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 border-r border-border bg-surface sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/30 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-64 max-w-[82vw] bg-surface border-r border-border h-full shadow-elevated">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface/90 backdrop-blur px-4">
          <button onClick={() => setMobileOpen(true)} className="text-ink p-1" aria-label="Open navigation">
            <Menu className="h-5 w-5" />
          </button>
          <CastraLogo size={22} />
          <Link href="/notifications" className="relative p-1 text-ink-secondary">
            <Bell className="h-5 w-5" />
            {unread > 0 && <span className="absolute top-0 right-0 h-2 w-2 rounded-full bg-accent" />}
          </Link>
        </header>

        <main className="flex-1 w-full">{children}</main>
      </div>
    </div>
  );
}

export function DifficultyBadge({ difficulty }: { difficulty: string }) {
  const styles: Record<string, string> = {
    EASY: "bg-sage-soft text-sage",
    MEDIUM: "bg-amber-soft text-amber",
    HARD: "bg-crimson-soft text-crimson",
    EXPERT: "bg-slate-soft text-slate-accent",
    BEGINNER: "bg-sage-soft text-sage",
    INTERMEDIATE: "bg-amber-soft text-amber",
    ADVANCED: "bg-crimson-soft text-crimson",
  };
  const label = difficulty.charAt(0) + difficulty.slice(1).toLowerCase();
  return <span className={cn("castra-badge", styles[difficulty] || "bg-elevated text-ink-secondary")}>{label}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    ACCEPTED: "bg-sage-soft text-sage",
    WRONG_ANSWER: "bg-crimson-soft text-crimson",
    COMPILATION_ERROR: "bg-amber-soft text-amber",
    RUNTIME_ERROR: "bg-crimson-soft text-crimson",
    TIME_LIMIT_EXCEEDED: "bg-amber-soft text-amber",
    ACTIVE: "bg-sage-soft text-sage",
    WAITING: "bg-amber-soft text-amber",
    REGISTRATION: "bg-slate-soft text-slate-accent",
    COMPLETED: "bg-elevated text-ink-secondary",
    ENDED: "bg-elevated text-ink-secondary",
    SUSPENDED: "bg-crimson-soft text-crimson",
  };
  return <span className={cn("castra-badge", styles[status] || "bg-elevated text-ink-secondary")}>{status.replace(/_/g, " ")}</span>;
}
