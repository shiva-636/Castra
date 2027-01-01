"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { CastraLogo } from "@/components/CastraLogo";
import { useApp } from "@/components/Providers";

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useApp();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        return;
      }
      toast({ type: "success", title: `Welcome back, ${data.user.username}` });
      router.push(data.user.role === "GAME_MASTER" ? "/admin" : "/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center justify-center p-6">
      <Link href="/" className="mb-8">
        <CastraLogo size={32} />
      </Link>
      <div className="castra-card w-full max-w-md p-8">
        <h1 className="font-editorial text-3xl text-ink mb-1.5">Sign in to CASTRA</h1>
        <p className="text-sm text-ink-secondary mb-6">Continue your learning paths, practice runs, and arena battles.</p>

        {error && (
          <div className="mb-4 rounded-sm border border-crimson/30 bg-crimson-soft px-3.5 py-2.5 text-xs font-medium text-crimson">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="identifier" className="castra-label">Email or Username</label>
            <input
              id="identifier"
              className="castra-input"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="alex or alex@example.com"
              required
              autoComplete="username"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="password" className="text-xs font-medium uppercase tracking-wider text-ink-muted">Password</label>
              <Link href="/forgot-password" className="text-xs text-accent-text hover:underline">Forgot password?</Link>
            </div>
            <input
              id="password"
              type="password"
              className="castra-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />
          </div>
          <button type="submit" disabled={loading} className="castra-btn-primary w-full py-2.5">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Sign in <ArrowRight className="h-4 w-4" /></>}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-secondary">
          New to CASTRA?{" "}
          <Link href="/register" className="font-medium text-accent-text hover:underline">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
