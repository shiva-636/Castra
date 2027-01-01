import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;

  const [achievements, userAchievements] = await Promise.all([
    prisma.achievement.findMany({ orderBy: [{ category: "asc" }, { conditionValue: "asc" }] }),
    prisma.userAchievement.findMany({ where: { userId: auth.user.id } }),
  ]);

  const map = new Map(userAchievements.map((u) => [u.achievementId, u]));
  const items = achievements.map((a) => ({
    ...a,
    progress: map.get(a.id)?.progress ?? 0,
    unlocked: map.get(a.id)?.unlocked ?? false,
    unlockedAt: map.get(a.id)?.unlockedAt ?? null,
  }));

  return NextResponse.json({
    achievements: items,
    summary: {
      total: items.length,
      unlocked: items.filter((i) => i.unlocked).length,
    },
  });
}
