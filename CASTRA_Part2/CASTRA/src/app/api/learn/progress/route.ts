import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { grantAtomicReward, evaluateUserAchievements } from "@/lib/rewards";

const schema = z.object({
  lessonId: z.string().min(1),
  completed: z.boolean().default(true),
  score: z.number().int().min(0).max(100).optional(),
});

export async function POST(req: Request) {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const lesson = await prisma.lesson.findUnique({ where: { id: parsed.data.lessonId } });
  if (!lesson) {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  }

  const progress = await prisma.lessonProgress.upsert({
    where: { userId_lessonId: { userId: auth.user.id, lessonId: lesson.id } },
    update: {
      completed: parsed.data.completed,
      score: parsed.data.score ?? undefined,
      completedAt: parsed.data.completed ? new Date() : undefined,
    },
    create: {
      userId: auth.user.id,
      lessonId: lesson.id,
      completed: parsed.data.completed,
      score: parsed.data.score ?? null,
      completedAt: parsed.data.completed ? new Date() : null,
    },
  });

  let rewardGranted = false;
  if (parsed.data.completed && lesson.xpReward > 0) {
    const r = await grantAtomicReward({
      userId: auth.user.id,
      xp: lesson.xpReward,
      money: 0,
      source: "LESSON",
      sourceId: lesson.id,
      idempotencyKey: `lesson:${auth.user.id}:${lesson.id}`,
      note: `Completed lesson: ${lesson.title}`,
    });
    rewardGranted = r.granted;
    await evaluateUserAchievements(auth.user.id);
  }

  return NextResponse.json({ progress, rewardGranted, xpAwarded: rewardGranted ? lesson.xpReward : 0 });
}
