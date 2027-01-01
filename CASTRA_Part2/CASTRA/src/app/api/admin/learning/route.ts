import { NextResponse } from "next/server";
import { z } from "zod";
import { requireGameMaster, getClientIp } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import { slugify } from "@/lib/utils";

export async function GET() {
  const auth = await requireGameMaster();
  if ("response" in auth) return auth.response;

  const [courses, languages] = await Promise.all([
    prisma.course.findMany({
      include: {
        language: true,
        lessons: { orderBy: { sortOrder: "asc" } },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    }),
    prisma.language.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  return NextResponse.json({ courses, languages });
}

const createCourseSchema = z.object({
  entity: z.literal("course"),
  languageSlug: z.string().min(1),
  title: z.string().trim().min(3).max(120),
  summary: z.string().trim().min(5).max(500),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"]),
  estimatedMinutes: z.number().int().min(10).max(2000).default(60),
});

const createLessonSchema = z.object({
  entity: z.literal("lesson"),
  courseId: z.string().min(1),
  title: z.string().trim().min(3).max(120),
  kind: z.enum(["LESSON", "EXAMPLE", "PRACTICE", "MINI_PROJECT", "ASSESSMENT"]).default("LESSON"),
  contentMarkdown: z.string().min(5),
  codeExample: z.string().optional(),
  xpReward: z.number().int().min(0).max(200).default(10),
});

export async function POST(req: Request) {
  const auth = await requireGameMaster();
  if ("response" in auth) return auth.response;

  const raw = await req.json().catch(() => ({}));
  if (raw.entity === "course") {
    const parsed = createCourseSchema.safeParse(raw);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid course" }, { status: 400 });
    const lang = await prisma.language.findUnique({ where: { slug: parsed.data.languageSlug } });
    if (!lang) return NextResponse.json({ error: "Invalid language" }, { status: 400 });
    const course = await prisma.course.create({
      data: {
        languageId: lang.id,
        slug: `${slugify(parsed.data.title)}-${Math.random().toString(36).slice(2, 5)}`,
        title: parsed.data.title,
        summary: parsed.data.summary,
        difficulty: parsed.data.difficulty,
        estimatedMinutes: parsed.data.estimatedMinutes,
        isPublished: true,
      },
    });
    await recordAuditLog({ actorId: auth.user.id, action: "COURSE_CREATED", targetType: "Course", targetId: course.id, details: { title: course.title }, ipAddress: getClientIp(req) });
    return NextResponse.json({ course }, { status: 201 });
  }

  if (raw.entity === "lesson") {
    const parsed = createLessonSchema.safeParse(raw);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid lesson" }, { status: 400 });
    const count = await prisma.lesson.count({ where: { courseId: parsed.data.courseId } });
    const lesson = await prisma.lesson.create({
      data: {
        courseId: parsed.data.courseId,
        slug: `${slugify(parsed.data.title)}-${Math.random().toString(36).slice(2, 5)}`,
        title: parsed.data.title,
        kind: parsed.data.kind,
        contentMarkdown: parsed.data.contentMarkdown,
        codeExample: parsed.data.codeExample ?? null,
        xpReward: parsed.data.xpReward,
        sortOrder: count + 1,
        isPublished: true,
      },
    });
    await recordAuditLog({ actorId: auth.user.id, action: "LESSON_CREATED", targetType: "Lesson", targetId: lesson.id, details: { title: lesson.title }, ipAddress: getClientIp(req) });
    return NextResponse.json({ lesson }, { status: 201 });
  }

  return NextResponse.json({ error: "Invalid entity type" }, { status: 400 });
}

export async function PATCH(req: Request) {
  const auth = await requireGameMaster();
  if ("response" in auth) return auth.response;
  const body = await req.json().catch(() => ({}));
  if (body.entity === "course" && body.id) {
    const course = await prisma.course.update({
      where: { id: body.id },
      data: { isPublished: Boolean(body.isPublished) },
    });
    await recordAuditLog({ actorId: auth.user.id, action: "COURSE_TOGGLED", targetType: "Course", targetId: course.id, details: { isPublished: course.isPublished }, ipAddress: getClientIp(req) });
    return NextResponse.json({ course });
  }
  return NextResponse.json({ error: "Invalid patch" }, { status: 400 });
}

export async function DELETE(req: Request) {
  const auth = await requireGameMaster();
  if ("response" in auth) return auth.response;
  const { searchParams } = new URL(req.url);
  const entity = searchParams.get("entity");
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  if (entity === "lesson") await prisma.lesson.delete({ where: { id } });
  else await prisma.course.delete({ where: { id } });
  await recordAuditLog({ actorId: auth.user.id, action: `${(entity || "COURSE").toUpperCase()}_DELETED`, targetType: entity || "Course", targetId: id, ipAddress: getClientIp(req) });
  return NextResponse.json({ ok: true });
}
