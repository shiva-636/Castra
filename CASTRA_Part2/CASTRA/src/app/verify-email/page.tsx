"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { CastraLogo } from "@/components/CastraLogo";

function VerifyContent() {
  const token = useSearchParams().get("token") || "";
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMsg("No verification token provided.");
      return;
    }
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) {
          setStatus("error");
          setMsg(d.error || "Verification failed");
        } else {
          setStatus("ok");
          setMsg(d.message);
        }
      })
      .catch(() => {
        setStatus("error");
        setMsg("Network error.");
      });
  }, [token]);

  return (
    <div className="castra-card w-full max-w-md p-8 text-center space-y-4">
      {status === "loading" && <Loader2 className="h-8 w-8 animate-spin text-accent mx-auto" />}
      {status === "ok" && <CheckCircle2 className="h-10 w-10 text-sage mx-auto" />}
      {status === "error" && <AlertCircle className="h-10 w-10 text-crimson mx-auto" />}
      <h1 className="font-editorial text-2xl text-ink">Email Verification</h1>
      <p className="text-sm text-ink-secondary">{msg || "Verifying your email address..."}</p>
      <Link href="/dashboard" className="castra-btn-primary">Go to Dashboard</Link>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center justify-center p-6">
      <Link href="/" className="mb-8"><CastraLogo size={32} /></Link>
      <Suspense fallback={<div className="castra-card p-8 text-sm text-ink-muted">Loading...</div>}>
        <VerifyContent />
      </Suspense>
    </div>
  );
}
