"use client";

import React, { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/Providers";

export default function SettingsPage() {
  const { setTheme, toast } = useApp();
  const [user, setUser] = useState<any>(null);
  const [bio, setBio] = useState("");
  const [country, setCountry] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState("python");
  const [themeChoice, setThemeChoice] = useState<"light" | "dark">("light");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (!d.user) return;
        setUser(d.user);
        setBio(d.user.bio || "");
        setCountry(d.user.country || "");
        setPreferredLanguage(d.user.preferredLanguage || "python");
        setThemeChoice(d.user.theme === "dark" ? "dark" : "light");
      });
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bio,
        country,
        preferredLanguage,
        theme: themeChoice,
        ...(newPassword ? { currentPassword, newPassword } : {}),
      }),
    });
    const d = await res.json();
    if (!res.ok) toast({ type: "error", title: "Could not save", message: d.error });
    else {
      setTheme(themeChoice);
      setCurrentPassword("");
      setNewPassword("");
      toast({ type: "success", title: "Settings updated" });
    }
  }

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-ink-muted mb-1">Account</p>
          <h1 className="font-editorial text-3xl text-ink">Settings</h1>
        </div>

        {!user ? (
          <div className="castra-card p-10 text-center text-sm text-ink-secondary">Sign in to manage your account settings.</div>
        ) : (
          <form onSubmit={save} className="castra-card p-6 sm:p-8 space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="castra-label">Username</label>
                <input className="castra-input opacity-70" value={user.username} disabled />
              </div>
              <div>
                <label className="castra-label">Player ID</label>
                <input className="castra-input font-mono opacity-70" value={user.playerCode} disabled />
              </div>
            </div>

            <div>
              <label className="castra-label">Bio</label>
              <textarea className="castra-input h-20 resize-none" value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell the arena about yourself..." />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="castra-label">Country / Region</label>
                <input className="castra-input" value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Optional" />
              </div>
              <div>
                <label className="castra-label">Preferred Language</label>
                <select className="castra-input" value={preferredLanguage} onChange={(e) => setPreferredLanguage(e.target.value)}>
                  {["python", "javascript", "c", "cpp", "java", "sql", "html", "css"].map((l) => (
                    <option key={l} value={l}>{l.toUpperCase()}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="castra-label">Interface Theme</label>
                <select className="castra-input" value={themeChoice} onChange={(e) => setThemeChoice(e.target.value as "light" | "dark")}>
                  <option value="light">Warm Light</option>
                  <option value="dark">Warm Charcoal Dark</option>
                </select>
              </div>
            </div>

            <div className="pt-4 border-t border-border space-y-3">
              <h2 className="text-sm font-semibold text-ink">Change Password (Optional)</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <input type="password" className="castra-input" placeholder="Current password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
                <input type="password" className="castra-input" placeholder="New password (min 8 chars)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              </div>
            </div>

            <button type="submit" className="castra-btn-primary">
              <Save className="h-4 w-4" /> Save Changes
            </button>
          </form>
        )}
      </div>
    </AppShell>
  );
}
