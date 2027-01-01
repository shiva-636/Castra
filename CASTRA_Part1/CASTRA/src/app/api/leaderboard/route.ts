import { NextResponse } from "next/server";
import type { LeaderboardScope } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { getLeaderboard } from "@/lib/leaderboard";
import { prisma } from "@/lib/prisma";

const VALID_SCOPES: LeaderboardScope[] = [
  "GLOBAL",
  "WEEKLY",
  "MONTHLY",
  "ALL_TIME",
  "SEASONAL",
  "LANGUAGE",
  "COMPETITION",
];

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawScope = (searchParams.get("scope") || "GLOBAL").toUpperCase() as LeaderboardScope;
  const scope: LeaderboardScope = VALID_SCOPES.includes(rawScope) ? rawScope : "GLOBAL";
  const scopeKey = searchParams.get("key") || "default";
  const search = searchParams.get("q") || "";
  const page = Number(searchParams.get("page") || "1");
  const pageSize = Number(searchParams.get("pageSize") || "25");

  const user = await getCurrentUser();
  const [board, languages, competitions, activeSeason] = await Promise.all([
    getLeaderboard({
      scope,
      scopeKey,
      search,
      page,
      pageSize,
      currentUserId: user?.id ?? null,
    }),
    prisma.language.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
    prisma.competition.findMany({ where: { isPublished: true }, orderBy: { startsAt: "desc" }, select: { id: true, title: true } }),
    prisma.season.findFirst({ where: { status: "ACTIVE" }, select: { id: true, name: true, endsAt: true } }),
  ]);

  return NextResponse.json({
    ...board,
    meta: { languages, competitions, activeSeason },
  });
}
