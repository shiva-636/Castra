import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import type { Difficulty } from "@prisma/client";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const language = searchParams.get("language") || "";
  const difficulty = searchParams.get("difficulty") || "";
  const topic = searchParams.get("topic") || "";
  const minXp = Number(searchParams.get("minXp") || "0");
  const page = Math.max(1, Number(searchParams.get("page") || "1"));
  const pageSize = Math.min(50, Math.max(6, Number(searchParams.get("pageSize") || "24")));

  const where: any = { isPublished: true };
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { code: { contains: q, mode: "insensitive" } },
      { topic: { contains: q, mode: "insensitive" } },
    ];
  }
  if (language && language !== "ALL") {
    where.language = { slug: language };
  }
  if (difficulty && ["EASY", "MEDIUM", "HARD", "EXPERT"].includes(difficulty)) {
    where.difficulty = difficulty as Difficulty;
  }
  if (topic && topic !== "ALL") {
    where.topic = { equals: topic, mode: "insensitive" };
  }
  if (minXp > 0) {
    where.xpReward = { gte: minXp };
  }

  const user = await getCurrentUser();
  const [total, challenges, languages, topicsRaw, solvedIds] = await Promise.all([
    prisma.challenge.count({ where }),
    prisma.challenge.findMany({
      where,
      include: {
        language: { select: { slug: true, name: true, color: true, icon: true } },
      },
      orderBy: [{ isDaily: "desc" }, { difficulty: "asc" }, { code: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.language.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.challenge.findMany({ where: { isPublished: true }, select: { topic: true }, distinct: ["topic"] }),
    user
      ? prisma.challengeCompletion.findMany({ where: { userId: user.id }, select: { challengeId: true } })
      : Promise.resolve([]),
  ]);

  const solvedSet = new Set(solvedIds.map((s) => s.challengeId));

  return NextResponse.json({
    total,
    page,
    pageSize,
    languages,
    topics: topicsRaw.map((t) => t.topic).sort(),
    challenges: challenges.map((c) => ({
      id: c.id,
      code: c.code,
      slug: c.slug,
      title: c.title,
      difficulty: c.difficulty,
      topic: c.topic,
      xpReward: c.xpReward,
      moneyReward: c.moneyReward,
      timeLimitMs: c.timeLimitMs,
      memoryLimitMb: c.memoryLimitMb,
      isDaily: c.isDaily,
      solvedCount: c.solvedCount,
      attemptCount: c.attemptCount,
      language: c.language,
      solved: solvedSet.has(c.id),
    })),
  });
}
