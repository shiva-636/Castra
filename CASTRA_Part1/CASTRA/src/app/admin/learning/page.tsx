"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { AppShell, DifficultyBadge } from "@/components/AppShell";
import { useApp } from "@/components/Providers";

export default function AdminLearningPage() {
  const { toast } = useApp();
  const [courses, setCourses] = useState<any[]>([]);
  const [languages, setLanguages] = useState<any[]>([]);
  const [courseForm, setCourseForm] = useState({ title: "", summary: "", languageSlug: "python", difficulty: "BEGINNER" });

  const load = () => {
    fetch("/api/admin/learning").then((r) => r.json()).then((d) => {
      setCourses(d.courses || []);
      setLanguages(d.languages || []);
    });
  };

  useEffect(() => {
    load();
  }, []);

  async function addCourse(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/learning", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "course", ...courseForm }),
    });
    if (res.ok) {
      toast({ type: "success", title: "Course created" });
      setCourseForm({ title: "", summary: "", languageSlug: "python", difficulty: "BEGINNER" });
      load();
    }
  }

  async function toggle(c: any) {
    await fetch("/api/admin/learning", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "course", id: c.id, isPublished: !c.isPublished }),
    });
    load();
  }

  async function delCourse(id: string) {
    await fetch(`/api/admin/learning?entity=course&id=${id}`, { method: "DELETE" });
    load();
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-accent-text mb-1">Game Master</p>
          <h1 className="font-editorial text-3xl text-ink">Learning Hub Curriculum</h1>
        </div>

        <form onSubmit={addCourse} className="castra-card p-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input className="castra-input sm:col-span-2" placeholder="Course title..." value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} required />
          <select className="castra-input" value={courseForm.languageSlug} onChange={(e) => setCourseForm({ ...courseForm, languageSlug: e.target.value })}>
            {languages.map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
          </select>
          <select className="castra-input" value={courseForm.difficulty} onChange={(e) => setCourseForm({ ...courseForm, difficulty: e.target.value })}>
            <option value="BEGINNER">Beginner</option>
            <option value="INTERMEDIATE">Intermediate</option>
            <option value="ADVANCED">Advanced</option>
            <option value="EXPERT">Expert</option>
          </select>
          <input className="castra-input sm:col-span-3" placeholder="Short summary..." value={courseForm.summary} onChange={(e) => setCourseForm({ ...courseForm, summary: e.target.value })} required />
          <button type="submit" className="castra-btn-primary text-xs"><Plus className="h-4 w-4" /> Add Course</button>
        </form>

        <div className="space-y-3">
          {courses.map((c) => (
            <div key={c.id} className="castra-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-[11px] font-semibold text-white px-2 py-0.5 rounded-sm" style={{ backgroundColor: c.language.color }}>{c.language.name}</span>
                  <DifficultyBadge difficulty={c.difficulty} />
                  {!c.isPublished && <span className="castra-badge bg-amber-soft text-amber">Draft</span>}
                </div>
                <p className="font-semibold text-ink">{c.title}</p>
                <p className="text-xs text-ink-muted">{c.lessons.length} lessons · {c.summary}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => toggle(c)} className="castra-btn-secondary text-xs py-1.5">{c.isPublished ? "Unpublish" : "Publish"}</button>
                <button onClick={() => delCourse(c.id)} className="castra-btn-secondary text-xs py-1.5 text-crimson"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
