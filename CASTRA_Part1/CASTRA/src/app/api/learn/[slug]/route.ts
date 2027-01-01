import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();

  const course = await prisma.course.findFirst({
    where: { OR: [{ slug }, { id: slug }] },
    include: {
      language: true,
      lessons: {
        where: user?.role === "GAME_MASTER" ? {} : { isPublished: true },
        orderBy: { sortOrder: "asc" },
        include: {
          challenge: { select: { id: true, code: true, title: true, difficulty: true, xpReward: true } },
        },
      },
    },
  });

  if (!course || (!course.isPublished && user?.role !== "GAME_MASTER")) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }

  const progress = user
    ? await prisma.lessonProgress.findMany({
        where: { userId: user.id, lessonId: { in: course.lessons.map((l) => l.id) } },
      })
    : [];
  const pMap = new Map(progress.map((p) => [p.lessonId, p]));

  return NextResponse.json({
    course: {
      ...course,
      lessons: course.lessons.map((l) => ({
        ...l,
        completed: pMap.get(l.id)?.completed ?? false,
        completedAt: pMap.get(l.id)?.completedAt ?? null,
      })),
    },
  });
}
