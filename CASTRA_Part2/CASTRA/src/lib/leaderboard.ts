import type { LeaderboardScope, RankMovement } from "@prisma/client";
import { prisma } from "./prisma";

export interface LeaderboardEntry {
  rank: number;
  previousRank: number | null;
  movement: RankMovement;
  userId: string;
  username: string;
  playerCode: string;
  avatarUrl: string | null;
  level: number;
  xp: number;
  challengesCompleted: number;
  accuracy: number;
  wins: number;
  streak: number;
}

export interface LeaderboardResult {
  scope: LeaderboardScope;
  scopeKey: string;
  total: number;
  page: number;
  pageSize: number;
  entries: LeaderboardEntry[];
  topThree: LeaderboardEntry[];
  currentUserEntry: LeaderboardEntry | null;
}

export async function getLeaderboard(params: {
  scope: LeaderboardScope;
  scopeKey?: string;
  search?: string;
  page?: number;
  pageSize?: number;
  currentUserId?: string | null;
}): Promise<LeaderboardResult> {
  const scope = params.scope;
  const scopeKey = params.scopeKey || "default";
  const page = Math.max(1, params.page || 1);
  const pageSize = Math.min(100, Math.max(5, params.pageSize || 25));
  const search = (params.search || "").trim().toLowerCase();

  let ranked: Array<Omit<LeaderboardEntry, "previousRank" | "movement">> = [];

  if (scope === "COMPETITION" && scopeKey !== "default") {
    const entries = await prisma.competitionParticipant.findMany({
      where: { competitionId: scopeKey },
      include: {
        user: { include: { profile: true } },
      },
      orderBy: [{ score: "desc" }, { penaltySeconds: "asc" }, { registeredAt: "asc" }],
    });
    ranked = entries.map((e, i) => ({
      rank: i + 1,
      userId: e.userId,
      username: e.user.username,
      playerCode: e.user.playerCode,
      avatarUrl: e.user.avatarUrl,
      level: e.user.profile?.level ?? 1,
      xp: Math.round(e.score),
      challengesCompleted: e.solvedCount,
      accuracy: e.user.profile?.accuracy ?? 0,
      wins: e.user.profile?.battleWins ?? 0,
      streak: e.user.profile?.currentStreak ?? 0,
    }));
  } else if (scope === "WEEKLY" || scope === "MONTHLY") {
    const since = new Date(Date.now() - (scope === "WEEKLY" ? 7 : 30) * 24 * 60 * 60 * 1000);
    const grouped = await prisma.xpTransaction.groupBy({
      by: ["userId"],
      where: { createdAt: { gte: since } },
      _sum: { amount: true },
    });
    const users = await prisma.user.findMany({
      where: { status: "ACTIVE", role: "PLAYER" },
      include: { profile: true },
    });
    const xpMap = new Map(grouped.map((g) => [g.userId, g._sum.amount ?? 0]));
    const rows = users.map((u) => ({
      userId: u.id,
      username: u.username,
      playerCode: u.playerCode,
      avatarUrl: u.avatarUrl,
      level: u.profile?.level ?? 1,
      xp: xpMap.get(u.id) ?? 0,
      challengesCompleted: u.profile?.challengesCompleted ?? 0,
      accuracy: u.profile?.accuracy ?? 0,
      wins: u.profile?.battleWins ?? 0,
      streak: u.profile?.currentStreak ?? 0,
    }));
    rows.sort(
      (a, b) =>
        b.xp - a.xp ||
        b.challengesCompleted - a.challengesCompleted ||
        b.accuracy - a.accuracy ||
        a.username.localeCompare(b.username)
    );
    ranked = rows.map((r, i) => ({ rank: i + 1, ...r }));
  } else if (scope === "LANGUAGE" && scopeKey !== "default") {
    const completions = await prisma.challengeCompletion.findMany({
      where: { challenge: { language: { slug: scopeKey } } },
      select: { userId: true, xpAwarded: true },
    });
    const agg = new Map<string, { xp: number; count: number }>();
    for (const c of completions) {
      const prev = agg.get(c.userId) ?? { xp: 0, count: 0 };
      agg.set(c.userId, { xp: prev.xp + c.xpAwarded, count: prev.count + 1 });
    }
    const users = await prisma.user.findMany({
      where: { id: { in: Array.from(agg.keys()) }, status: "ACTIVE" },
      include: { profile: true },
    });
    const rows = users.map((u) => ({
      userId: u.id,
      username: u.username,
      playerCode: u.playerCode,
      avatarUrl: u.avatarUrl,
      level: u.profile?.level ?? 1,
      xp: agg.get(u.id)?.xp ?? 0,
      challengesCompleted: agg.get(u.id)?.count ?? 0,
      accuracy: u.profile?.accuracy ?? 0,
      wins: u.profile?.battleWins ?? 0,
      streak: u.profile?.currentStreak ?? 0,
    }));
    rows.sort(
      (a, b) =>
        b.xp - a.xp ||
        b.challengesCompleted - a.challengesCompleted ||
        b.accuracy - a.accuracy ||
        a.username.localeCompare(b.username)
    );
    ranked = rows.map((r, i) => ({ rank: i + 1, ...r }));
  } else if (scope === "SEASONAL") {
    const activeSeason = await prisma.season.findFirst({ where: { status: "ACTIVE" }, orderBy: { startsAt: "desc" } });
    const users = await prisma.user.findMany({
      where: { status: "ACTIVE", role: "PLAYER" },
      include: { profile: true },
    });
    const xpMap = new Map<string, number>();
    if (activeSeason) {
      const grouped = await prisma.xpTransaction.groupBy({
        by: ["userId"],
        where: { seasonId: activeSeason.id },
        _sum: { amount: true },
      });
      grouped.forEach((g) => xpMap.set(g.userId, g._sum.amount ?? 0));
    }
    const rows = users.map((u) => ({
      userId: u.id,
      username: u.username,
      playerCode: u.playerCode,
      avatarUrl: u.avatarUrl,
      level: u.profile?.level ?? 1,
      xp: xpMap.get(u.id) ?? 0,
      challengesCompleted: u.profile?.challengesCompleted ?? 0,
      accuracy: u.profile?.accuracy ?? 0,
      wins: u.profile?.battleWins ?? 0,
      streak: u.profile?.currentStreak ?? 0,
    }));
    rows.sort(
      (a, b) =>
        b.xp - a.xp ||
        b.challengesCompleted - a.challengesCompleted ||
        b.accuracy - a.accuracy ||
        a.username.localeCompare(b.username)
    );
    ranked = rows.map((r, i) => ({ rank: i + 1, ...r }));
  } else {
    // GLOBAL & ALL_TIME
    const users = await prisma.user.findMany({
      where: { status: "ACTIVE", role: "PLAYER" },
      include: { profile: true },
    });
    const rows = users.map((u) => ({
      userId: u.id,
      username: u.username,
      playerCode: u.playerCode,
      avatarUrl: u.avatarUrl,
      level: u.profile?.level ?? 1,
      xp: u.profile?.totalXp ?? 0,
      challengesCompleted: u.profile?.challengesCompleted ?? 0,
      accuracy: u.profile?.accuracy ?? 0,
      wins: u.profile?.battleWins ?? 0,
      streak: u.profile?.currentStreak ?? 0,
    }));
    rows.sort(
      (a, b) =>
        b.xp - a.xp ||
        b.challengesCompleted - a.challengesCompleted ||
        b.accuracy - a.accuracy ||
        a.username.localeCompare(b.username)
    );
    ranked = rows.map((r, i) => ({ rank: i + 1, ...r }));
  }

  // Merge movement from most recent historical snapshot
  const previousSnaps = await prisma.leaderboardSnapshot.findMany({
    where: { scope, scopeKey },
    orderBy: { capturedAt: "desc" },
    distinct: ["userId"],
    select: { userId: true, rank: true },
  });
  const prevRankMap = new Map(previousSnaps.map((s) => [s.userId, s.rank]));

  const fullEntries: LeaderboardEntry[] = ranked.map((r) => {
    const previousRank = prevRankMap.get(r.userId) ?? null;
    let movement: RankMovement = "NEW";
    if (previousRank !== null) {
      if (r.rank < previousRank) movement = "UP";
      else if (r.rank > previousRank) movement = "DOWN";
      else movement = "SAME";
    }
    return { ...r, previousRank, movement };
  });

  const topThree = fullEntries.slice(0, 3);
  const currentUserEntry = params.currentUserId
    ? fullEntries.find((e) => e.userId === params.currentUserId) ?? null
    : null;

  const filtered = search
    ? fullEntries.filter(
        (e) =>
          e.username.toLowerCase().includes(search) ||
          e.playerCode.toLowerCase().includes(search)
      )
    : fullEntries;

  const start = (page - 1) * pageSize;
  const entries = filtered.slice(start, start + pageSize);

  return {
    scope,
    scopeKey,
    total: filtered.length,
    page,
    pageSize,
    entries,
    topThree,
    currentUserEntry,
  };
}

export async function refreshRankSnapshots() {
  const globalBoard = await getLeaderboard({ scope: "GLOBAL", pageSize: 200 });
  const weeklyBoard = await getLeaderboard({ scope: "WEEKLY", pageSize: 200 });
  const activeSeason = await prisma.season.findFirst({ where: { status: "ACTIVE" } });

  for (const e of globalBoard.entries) {
    await prisma.playerProfile.updateMany({
      where: { userId: e.userId },
      data: { globalRank: e.rank },
    });
  }
  for (const e of weeklyBoard.entries) {
    await prisma.playerProfile.updateMany({
      where: { userId: e.userId },
      data: { weeklyRank: e.rank },
    });
  }

  if (globalBoard.entries.length > 0) {
    await prisma.leaderboardSnapshot.createMany({
      data: globalBoard.entries.map((e) => ({
        seasonId: activeSeason?.id ?? null,
        scope: "GLOBAL",
        scopeKey: "default",
        userId: e.userId,
        rank: e.rank,
        previousRank: e.previousRank,
        movement: e.movement,
        xp: e.xp,
        challengesCompleted: e.challengesCompleted,
        accuracy: e.accuracy,
        wins: e.wins,
        streak: e.streak,
      })),
    });
  }
}
