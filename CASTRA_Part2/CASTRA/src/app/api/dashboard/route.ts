import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPeriodKey } from "@/lib/utils";
import { getLeaderboard } from "@/lib/leaderboard";

export async function GET() {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;
  const user = auth.user;

  const todayKey = getPeriodKey("DAILY");
  const weekAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
  weekAgo.setUTCHours(0, 0, 0, 0);

  const [
    profile,
    levels,
    globalBoard,
    weeklyBoard,
    xpHistory,
    recentSubs,
    activeCompetitions,
    dailyMissions,
    userMissions,
    recentAchievements,
    languages,
    solvedByUser,
    announcements,
    recommendedRaw,
  ] = await Promise.all([
    prisma.playerProfile.findUnique({ where: { userId: user.id } }),
    prisma.levelConfig.findMany({ orderBy: { level: "asc" } }),
    getLeaderboard({ scope: "GLOBAL", currentUserId: user.id, pageSize: 5 }),
    getLeaderboard({ scope: "WEEKLY", currentUserId: user.id, pageSize: 5 }),
    prisma.xpTransaction.findMany({
      where: { userId: user.id, createdAt: { gte: weekAgo } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.submission.findMany({
      where: { userId: user.id, mode: "SUBMIT" },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { challenge: { select: { id: true, code: true, title: true, difficulty: true } } },
    }),
    prisma.competition.findMany({
      where: { status: { in: ["ACTIVE", "REGISTRATION"] }, isPublished: true },
      orderBy: { startsAt: "asc" },
      take: 3,
      include: { _count: { select: { participants: true, challenges: true } } },
    }),
    prisma.mission.findMany({ where: { isActive: true, type: "DAILY" }, take: 4 }),
    prisma.userMission.findMany({ where: { userId: user.id, periodKey: todayKey } }),
    prisma.userAchievement.findMany({
      where: { userId: user.id, unlocked: true },
      orderBy: { unlockedAt: "desc" },
      take: 4,
      include: { achievement: true },
    }),
    prisma.language.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.challengeCompletion.findMany({
      where: { userId: user.id },
      select: { challengeId: true, challenge: { select: { language: { select: { slug: true } } } } },
    }),
    prisma.announcement.findMany({ where: { isPublished: true }, orderBy: { createdAt: "desc" }, take: 2 }),
    prisma.challenge.findMany({
      where: { isPublished: true },
      include: { language: { select: { slug: true, name: true, color: true, icon: true } } },
      orderBy: [{ isDaily: "desc" }, { difficulty: "asc" }],
      take: 12,
    }),
  ]);

  const currentLevel = profile?.level ?? 1;
  const currentXp = profile?.totalXp ?? 0;
  const curLvlCfg = levels.find((l) => l.level === currentLevel) ?? levels[0];
  const nextLvlCfg = levels.find((l) => l.level === currentLevel + 1) ?? null;

  // Build 7-day XP chart series
  const dayBuckets = new Map<string, number>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    dayBuckets.set(d.toISOString().slice(0, 10), 0);
  }
  for (const tx of xpHistory) {
    const key = tx.createdAt.toISOString().slice(0, 10);
    if (dayBuckets.has(key)) dayBuckets.set(key, (dayBuckets.get(key) ?? 0) + tx.amount);
  }
  const xpChart = Array.from(dayBuckets.entries()).map(([date, xp]) => ({
    day: new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short" }),
    xp,
  }));

  // Language proficiency counts
  const langCount = new Map<string, number>();
  const solvedSet = new Set<string>();
  for (const s of solvedByUser) {
    solvedSet.add(s.challengeId);
    const slug = s.challenge.language.slug;
    langCount.set(slug, (langCount.get(slug) ?? 0) + 1);
  }
  const languageStats = languages.map((l) => ({
    slug: l.slug,
    name: l.name,
    color: l.color,
    solved: langCount.get(l.slug) ?? 0,
  }));

  const umMap = new Map(userMissions.map((m) => [m.missionId, m]));
  const missions = dailyMissions.map((m) => ({
    ...m,
    progress: umMap.get(m.id)?.progress ?? 0,
    completed: umMap.get(m.id)?.completed ?? false,
    claimed: umMap.get(m.id)?.claimed ?? false,
  }));

  const recommended = recommendedRaw.filter((c) => !solvedSet.has(c.id)).slice(0, 4);

  return NextResponse.json({
    user: {
      username: user.username,
      playerCode: user.playerCode,
      role: user.role,
      preferredLanguage: user.preferredLanguage,
    },
    stats: {
      level: currentLevel,
      levelTitle: curLvlCfg?.title ?? "Initiate",
      levelColor: curLvlCfg?.badgeColor ?? "#C96442",
      totalXp: currentXp,
      nextLevelXp: nextLvlCfg?.minXp ?? currentXp,
      currentLevelMinXp: curLvlCfg?.minXp ?? 0,
      walletBalance: profile?.walletBalance ?? 0,
      globalRank: globalBoard.currentUserEntry?.rank ?? null,
      weeklyRank: weeklyBoard.currentUserEntry?.rank ?? null,
      challengesCompleted: profile?.challengesCompleted ?? 0,
      accuracy: profile?.accuracy ?? 0,
      currentStreak: profile?.currentStreak ?? 0,
      battleWins: profile?.battleWins ?? 0,
    },
    xpChart,
    languageStats,
    recentActivity: recentSubs,
    activeCompetitions,
    dailyMissions: missions,
    recentAchievements: recentAchievements.map((ua) => ({
      ...ua.achievement,
      unlockedAt: ua.unlockedAt,
    })),
    recommended,
    announcements,
  });
}
