import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const language = searchParams.get("language") || "";
  const user = await getCurrentUser();

  const where: any = { isPublished: true };
  if (language && language !== "ALL") {
    where.language = { slug: language };
  }

  const [languages, courses, progress] = await Promise.all([
    prisma.language.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.course.findMany({
      where,
      include: {
        language: { select: { slug: true, name: true, color: true, icon: true } },
        lessons: { where: { isPublished: true }, orderBy: { sortOrder: "asc" }, select: { id: true, title: true, kind: true } },
      },
      orderBy: [{ sortOrder: "asc" }],
    }),
    user
      ? prisma.lessonProgress.findMany({ where: { userId: user.id, completed: true }, select: { lessonId: true } })
      : Promise.resolve([]),
  ]);

  const doneSet = new Set(progress.map((p) => p.lessonId));

  return NextResponse.json({
    languages,
    courses: courses.map((c) => {
      const totalLessons = c.lessons.length;
      const completedLessons = c.lessons.filter((l) => doneSet.has(l.id)).length;
      return {
        id: c.id,
        slug: c.slug,
        title: c.title,
        summary: c.summary,
        difficulty: c.difficulty,
        estimatedMinutes: c.estimatedMinutes,
        language: c.language,
        totalLessons,
        completedLessons,
        progressPct: totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0,
      };
    }),
  });
}
