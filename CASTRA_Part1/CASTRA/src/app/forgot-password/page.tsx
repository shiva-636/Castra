"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, MailCheck } from "lucide-react";
import { CastraLogo } from "@/components/CastraLogo";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Could not send reset link");
      else {
        setMessage(data.message);
        if (data.resetUrlPreview) setPreviewUrl(data.resetUrlPreview);
      }
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center justify-center p-6">
      <Link href="/" className="mb-8"><CastraLogo size={32} /></Link>
      <div className="castra-card w-full max-w-md p-8">
        <h1 className="font-editorial text-3xl text-ink mb-2">Reset password</h1>
        <p className="text-sm text-ink-secondary mb-6">Enter your email address and we will issue a secure password reset token.</p>

        {message ? (
          <div className="space-y-4">
            <div className="rounded-sm border border-sage/30 bg-sage-soft p-4 flex gap-3 text-sm text-sage">
              <MailCheck className="h-5 w-5 shrink-0" />
              <span>{message}</span>
            </div>
            {previewUrl && (
              <div className="rounded-sm border border-border bg-elevated p-3 text-xs">
                <p className="font-medium text-ink mb-1">Dev mode reset link (no SMTP configured):</p>
                <a href={previewUrl} className="text-accent-text break-all hover:underline">{previewUrl}</a>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            {error && <div className="rounded-sm bg-crimson-soft px-3.5 py-2 text-xs text-crimson">{error}</div>}
            <div>
              <label htmlFor="email" className="castra-label">Email Address</label>
              <input id="email" type="email" className="castra-input" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <button type="submit" disabled={loading} className="castra-btn-primary w-full py-2.5">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send Reset Link"}
            </button>
          </form>
        )}

        <Link href="/login" className="mt-6 inline-flex items-center gap-1.5 text-sm text-ink-secondary hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
      </div>
    </div>
  );
}
