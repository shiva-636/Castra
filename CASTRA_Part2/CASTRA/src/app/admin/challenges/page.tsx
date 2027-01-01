"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, Eye, EyeOff } from "lucide-react";
import { AppShell, DifficultyBadge } from "@/components/AppShell";
import { useApp } from "@/components/Providers";
import { formatMoney } from "@/lib/utils";

export default function AdminChallengesPage() {
  const { toast } = useApp();
  const [challenges, setChallenges] = useState<any[]>([]);
  const [languages, setLanguages] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: "",
    languageSlug: "python",
    difficulty: "EASY",
    topic: "Arrays & Loops",
    descriptionMarkdown: "",
    starterCode: "",
    solutionCode: "",
    solutionExplanation: "",
    sampleInput: "",
    sampleOutput: "",
    hiddenInput: "",
    hiddenOutput: "",
  });

  const load = () => {
    fetch("/api/admin/challenges")
      .then((r) => r.json())
      .then((d) => {
        setChallenges(d.challenges || []);
        setLanguages(d.languages || []);
      });
  };

  useEffect(() => {
    load();
  }, []);

  async function createChallenge(e: React.FormEvent) {
    e.preventDefault();
    const testCases = [
      { input: form.sampleInput, expectedOutput: form.sampleOutput, isHidden: false, description: "Sample case" },
    ];
    if (form.hiddenOutput) {
      testCases.push({ input: form.hiddenInput, expectedOutput: form.hiddenOutput, isHidden: true, description: "Hidden case" });
    }
    const res = await fetch("/api/admin/challenges", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.title,
        languageSlug: form.languageSlug,
        difficulty: form.difficulty,
        topic: form.topic,
        descriptionMarkdown: form.descriptionMarkdown,
        starterCode: form.starterCode,
        solutionCode: form.solutionCode,
        solutionExplanation: form.solutionExplanation,
        testCases,
      }),
    });
    const d = await res.json();
    if (!res.ok) toast({ type: "error", title: "Failed", message: d.error });
    else {
      toast({ type: "success", title: `Created ${d.challenge.code}` });
      setShowForm(false);
      load();
    }
  }

  async function togglePublish(c: any) {
    await fetch("/api/admin/challenges", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: c.id, isPublished: !c.isPublished }),
    });
    toast({ type: "success", title: c.isPublished ? "Unpublished" : "Published" });
    load();
  }

  async function remove(id: string) {
    await fetch(`/api/admin/challenges?id=${id}`, { method: "DELETE" });
    toast({ type: "info", title: "Challenge deleted" });
    load();
  }

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-accent-text mb-1">Game Master</p>
            <h1 className="font-editorial text-3xl text-ink">Challenge Editor</h1>
          </div>
          <button onClick={() => setShowForm((s) => !s)} className="castra-btn-primary text-xs">
            <Plus className="h-4 w-4" /> New Challenge
          </button>
        </div>

        {showForm && (
          <form onSubmit={createChallenge} className="castra-card p-6 space-y-4">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="castra-label">Title</label>
                <input className="castra-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div>
                <label className="castra-label">Language</label>
                <select className="castra-input" value={form.languageSlug} onChange={(e) => setForm({ ...form, languageSlug: e.target.value })}>
                  {languages.map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
                </select>
              </div>
              <div>
                <label className="castra-label">Difficulty</label>
                <select className="castra-input" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                  <option value="EASY">Easy</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HARD">Hard</option>
                  <option value="EXPERT">Expert</option>
                </select>
              </div>
            </div>
            <div>
              <label className="castra-label">Topic</label>
              <input className="castra-input" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} required />
            </div>
            <div>
              <label className="castra-label">Problem Description (Markdown)</label>
              <textarea className="castra-input h-24" value={form.descriptionMarkdown} onChange={(e) => setForm({ ...form, descriptionMarkdown: e.target.value })} required />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="castra-label">Starter Code</label>
                <textarea className="castra-input font-mono text-xs h-28" value={form.starterCode} onChange={(e) => setForm({ ...form, starterCode: e.target.value })} required />
              </div>
              <div>
                <label className="castra-label">Reference Solution</label>
                <textarea className="castra-input font-mono text-xs h-28" value={form.solutionCode} onChange={(e) => setForm({ ...form, solutionCode: e.target.value })} required />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div><label className="castra-label">Sample Input</label><input className="castra-input font-mono text-xs" value={form.sampleInput} onChange={(e) => setForm({ ...form, sampleInput: e.target.value })} /></div>
              <div><label className="castra-label">Sample Output</label><input className="castra-input font-mono text-xs" value={form.sampleOutput} onChange={(e) => setForm({ ...form, sampleOutput: e.target.value })} required /></div>
              <div><label className="castra-label">Hidden Input</label><input className="castra-input font-mono text-xs" value={form.hiddenInput} onChange={(e) => setForm({ ...form, hiddenInput: e.target.value })} /></div>
              <div><label className="castra-label">Hidden Output</label><input className="castra-input font-mono text-xs" value={form.hiddenOutput} onChange={(e) => setForm({ ...form, hiddenOutput: e.target.value })} /></div>
            </div>
            <button type="submit" className="castra-btn-primary text-xs">Publish Challenge</button>
          </form>
        )}

        <div className="castra-card overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-border bg-elevated/60 text-[11px] uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Language</th>
                <th className="py-3 px-4">Difficulty</th>
                <th className="py-3 px-4 text-right">Rewards</th>
                <th className="py-3 px-4 text-right">Tests</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {challenges.map((c) => (
                <tr key={c.id} className="hover:bg-elevated/40">
                  <td className="py-3 px-4 font-mono text-xs text-ink-muted">{c.code}</td>
                  <td className="py-3 px-4 font-medium text-ink">{c.title}</td>
                  <td className="py-3 px-4 text-xs">{c.language.name}</td>
                  <td className="py-3 px-4"><DifficultyBadge difficulty={c.difficulty} /></td>
                  <td className="py-3 px-4 text-right font-mono text-xs">{c.xpReward} XP · {formatMoney(c.moneyReward)}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs">{c.testCases.length}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex gap-1.5">
                      <button onClick={() => togglePublish(c)} className="castra-btn-secondary text-[11px] py-1 px-2">
                        {c.isPublished ? <><EyeOff className="h-3 w-3" /> Unpublish</> : <><Eye className="h-3 w-3" /> Publish</>}
                      </button>
                      <button onClick={() => remove(c.id)} className="castra-btn-secondary text-[11px] py-1 px-2 text-crimson">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
