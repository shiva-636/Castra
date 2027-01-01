"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";
import { CastraLogo } from "@/components/CastraLogo";

function ResetForm() {
  const params = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) setError(data.error || "Reset failed");
    else setDone(true);
  }

  return (
    <div className="castra-card w-full max-w-md p-8">
      <h1 className="font-editorial text-3xl text-ink mb-2">Set new password</h1>
      {done ? (
        <div className="space-y-4">
          <div className="rounded-sm bg-sage-soft p-4 text-sm text-sage flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5" /> Password updated cleanly.
          </div>
          <Link href="/login" className="castra-btn-primary w-full">Sign in now</Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4 mt-4">
          {error && <div className="rounded-sm bg-crimson-soft px-3.5 py-2 text-xs text-crimson">{error}</div>}
          <div>
            <label htmlFor="password" className="castra-label">New Password (min 8 characters)</label>
            <input id="password" type="password" className="castra-input" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required />
          </div>
          <button type="submit" disabled={loading || !token} className="castra-btn-primary w-full py-2.5">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Update Password"}
          </button>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center justify-center p-6">
      <Link href="/" className="mb-8"><CastraLogo size={32} /></Link>
      <Suspense fallback={<div className="castra-card p-8 text-sm text-ink-muted">Loading...</div>}>
        <ResetForm />
      </Suspense>
    </div>
  );
}
