"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { CastraLogo } from "@/components/CastraLogo";
import { useApp } from "@/components/Providers";

const LANG_OPTIONS = [
  { slug: "python", label: "Python" },
  { slug: "javascript", label: "JavaScript" },
  { slug: "c", label: "C" },
  { slug: "cpp", label: "C++" },
  { slug: "java", label: "Java" },
  { slug: "sql", label: "SQL" },
  { slug: "html", label: "HTML" },
  { slug: "css", label: "CSS" },
];

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useApp();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState("python");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password, preferredLanguage }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed");
        return;
      }
      toast({
        type: "success",
        title: "Account created!",
        message: `Welcome, ${data.user.username}. Your ID is ${data.user.playerCode}.`,
      });
      router.push("/dashboard");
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
        <h1 className="font-editorial text-3xl text-ink mb-1.5">Create your account</h1>
        <p className="text-sm text-ink-secondary mb-6">Join CASTRA to practice, battle, and climb the live rankings.</p>

        {error && (
          <div className="mb-4 rounded-sm border border-crimson/30 bg-crimson-soft px-3.5 py-2.5 text-xs font-medium text-crimson">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="username" className="castra-label">Username</label>
            <input
              id="username"
              className="castra-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="ada_lovelace"
              required
              minLength={3}
              maxLength={24}
              pattern="[a-zA-Z0-9_]+"
            />
          </div>
          <div>
            <label htmlFor="email" className="castra-label">Email Address</label>
            <input
              id="email"
              type="email"
              className="castra-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>
          <div>
            <label htmlFor="password" className="castra-label">Password (min 8 characters)</label>
            <input
              id="password"
              type="password"
              className="castra-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={8}
            />
          </div>
          <div>
            <label htmlFor="preferredLanguage" className="castra-label">Primary Language</label>
            <select
              id="preferredLanguage"
              className="castra-input"
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value)}
            >
              {LANG_OPTIONS.map((l) => (
                <option key={l.slug} value={l.slug}>{l.label}</option>
              ))}
            </select>
          </div>
          <button type="submit" disabled={loading} className="castra-btn-primary w-full py-2.5">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Create Account <ArrowRight className="h-4 w-4" /></>}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-secondary">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-accent-text hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
