import Link from "next/link";
import { ArrowRight, BookOpen, Code2, Shield, Swords, Trophy, BarChart3, CheckCircle2, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { CastraLogo } from "@/components/CastraLogo";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const [user, languages, challengeCount, courseCount, playerCount, activeSeason] = await Promise.all([
    getCurrentUser(),
    prisma.language.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.challenge.count({ where: { isPublished: true } }),
    prisma.course.count({ where: { isPublished: true } }),
    prisma.user.count({ where: { role: "PLAYER" } }),
    prisma.season.findFirst({ where: { status: "ACTIVE" } }),
  ]);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-canvas/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/">
            <CastraLogo size={28} />
          </Link>
          <nav className="hidden md:flex items-center gap-7 text-sm text-ink-secondary">
            <Link href="/learn" className="hover:text-ink transition-colors">Learning Hub</Link>
            <Link href="/practice" className="hover:text-ink transition-colors">Practice Arena</Link>
            <Link href="/battles" className="hover:text-ink transition-colors">Battles</Link>
            <Link href="/leaderboard" className="hover:text-ink transition-colors">Leaderboard</Link>
          </nav>
          <div className="flex items-center gap-3">
            {user ? (
              <Link href="/dashboard" className="castra-btn-primary">
                Open Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link href="/login" className="castra-btn-ghost">Sign in</Link>
                <Link href="/register" className="castra-btn-primary">
                  Start Coding <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Editorial Hero */}
      <section className="mx-auto max-w-6xl px-6 pt-20 pb-16 lg:pt-24">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-7">
            <p className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-accent-text">
              <Sparkles className="h-3.5 w-3.5" />
              {activeSeason ? activeSeason.name : "Programming Learning & Competition"}
            </p>
            <h1 className="font-editorial text-5xl sm:text-6xl font-medium leading-[1.06] text-ink">
              A calmer place to master code and prove your craft.
            </h1>
            <p className="text-lg text-ink-secondary leading-relaxed max-w-xl">
              CASTRA unites structured multi-language learning, isolated code judging, real-time coding battles, and transparent database-driven rankings across eight essential languages.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link href={user ? "/practice" : "/register"} className="castra-btn-primary px-6 py-3 text-base">
                {user ? "Enter Practice Arena" : "Create Free Account"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/learn" className="castra-btn-secondary px-6 py-3 text-base">
                Explore Learning Paths
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-6 pt-6 border-t border-border max-w-lg">
              <div>
                <p className="font-editorial text-3xl text-ink">{languages.length}</p>
                <p className="text-xs text-ink-muted mt-0.5">Languages Supported</p>
              </div>
              <div>
                <p className="font-editorial text-3xl text-ink">{challengeCount}</p>
                <p className="text-xs text-ink-muted mt-0.5">Verified Challenges</p>
              </div>
              <div>
                <p className="font-editorial text-3xl text-ink">{courseCount}</p>
                <p className="text-xs text-ink-muted mt-0.5">Guided Courses</p>
              </div>
            </div>
          </div>

          {/* Warm Editorial Workspace Card */}
          <div className="lg:col-span-5">
            <div className="castra-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-border bg-elevated px-4 py-2.5">
                <span className="font-mono text-xs text-ink-secondary">CH-PY-001 · Sum of Even Numbers</span>
                <span className="castra-badge bg-sage-soft text-sage">Accepted</span>
              </div>
              <pre className="p-5 font-mono text-[12.5px] leading-relaxed text-ink overflow-x-auto bg-surface">
{`def solve(nums: list[int]) -> int:
    return sum(x for x in nums if x % 2 == 0)

# Real isolated sandbox evaluation
# Test 1/4: [1, 2, 3, 4, 5]     -> 6   ✓
# Test 2/4: [1, 3, 5]           -> 0   ✓
# Test 3/4: Hidden negative set -> 4   ✓
# Test 4/4: Hidden large set    -> 100 ✓`}
              </pre>
              <div className="flex items-center justify-between border-t border-border bg-elevated/60 px-4 py-3 text-xs">
                <span className="flex items-center gap-1.5 text-sage font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" /> 4/4 test cases · 18 ms
                </span>
                <span className="font-mono text-accent-text font-semibold">+10 XP · +$100</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Eight Languages */}
      <section className="border-y border-border bg-elevated/50 py-16">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-ink-muted mb-2">Curriculum & Judging</p>
              <h2 className="font-editorial text-3xl sm:text-4xl text-ink">Eight languages. One disciplined arena.</h2>
            </div>
            <Link href="/practice" className="text-sm font-medium text-accent-text hover:underline inline-flex items-center gap-1">
              Browse all challenges <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {languages.map((lang) => (
              <Link
                key={lang.id}
                href={`/practice?language=${lang.slug}`}
                className="castra-card-hover p-5 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className="inline-flex h-9 min-w-[36px] items-center justify-center rounded-sm px-2 font-mono text-xs font-semibold text-white"
                      style={{ backgroundColor: lang.color }}
                    >
                      {lang.icon}
                    </span>
                    <ArrowRight className="h-4 w-4 text-ink-muted group-hover:text-accent transition-colors" />
                  </div>
                  <h3 className="text-base font-semibold text-ink">{lang.name}</h3>
                  <p className="text-xs text-ink-secondary mt-1 leading-relaxed">{lang.tagline}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Core Pillars */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-medium uppercase tracking-widest text-ink-muted mb-2">Engineered for Integrity</p>
          <h2 className="font-editorial text-3xl sm:text-4xl text-ink">Every submission verified. Every reward atomic.</h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              icon: Code2,
              title: "Real Multi-Engine Judging",
              desc: "C, C++, Python, Java, and JavaScript execute inside isolated sandboxes (Judge0, Docker, or restricted workers). SQL runs against in-memory SQLite, and HTML/CSS undergo live preview plus DOM/AST assertions.",
            },
            {
              icon: Swords,
              title: "Live WebSocket Battles",
              desc: "Create public duels, team contests, or private invite rooms with synchronized timers, live scoreboards, and verified winner payouts.",
            },
            {
              icon: BarChart3,
              title: "Database-Driven Rankings",
              desc: "Global, weekly, monthly, seasonal, language-specific, and competition leaderboards computed directly from PostgreSQL with deterministic tie-breakers.",
            },
            {
              icon: BookOpen,
              title: "Structured Learning Hub",
              desc: "Progress seamlessly from Beginner to Expert with markdown lessons, code examples, interactive assessments, and resume-where-you-stopped tracking.",
            },
            {
              icon: Shield,
              title: "Duplicate-Proof Economy",
              desc: "Atomic Prisma transactions and unique idempotency keys ensure each challenge rewards XP and virtual currency strictly once upon verified completion.",
            },
            {
              icon: Trophy,
              title: "Full Game Master Console",
              desc: "Manage players, challenges, test cases, curriculum, seasons, missions, announcements, and audit logs with strict backend RBAC.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="castra-card p-6 space-y-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-sm bg-accent-soft text-accent-text">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-ink">{item.title}</h3>
                <p className="text-sm text-ink-secondary leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-surface py-12">
        <div className="mx-auto max-w-6xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <CastraLogo size={24} />
            <span className="text-xs text-ink-muted">
              {playerCount} registered {playerCount === 1 ? "player" : "players"} · Database-backed competitive platform
            </span>
          </div>
          <div className="flex items-center gap-6 text-xs text-ink-secondary">
            <Link href="/learn" className="hover:text-ink">Learn</Link>
            <Link href="/practice" className="hover:text-ink">Practice</Link>
            <Link href="/competitions" className="hover:text-ink">Competitions</Link>
            <Link href="/leaderboard" className="hover:text-ink">Leaderboard</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
