import { NextResponse } from "next/server";
import { z } from "zod";
import { requireGameMaster, getClientIp } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import { generateShortCode, slugify } from "@/lib/utils";

export async function GET() {
  const auth = await requireGameMaster();
  if ("response" in auth) return auth.response;

  const [challenges, languages, rewardConfigs] = await Promise.all([
    prisma.challenge.findMany({
      include: {
        language: true,
        testCases: { orderBy: { sortOrder: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.language.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.rewardConfig.findMany({ orderBy: { xpReward: "asc" } }),
  ]);

  return NextResponse.json({ challenges, languages, rewardConfigs });
}

const testCaseSchema = z.object({
  input: z.string(),
  expectedOutput: z.string(),
  isHidden: z.boolean().default(false),
  description: z.string().optional(),
});

const createSchema = z.object({
  title: z.string().trim().min(3).max(120),
  code: z.string().trim().optional(),
  languageSlug: z.string().min(1),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD", "EXPERT"]),
  topic: z.string().trim().min(2).max(60),
  descriptionMarkdown: z.string().min(10),
  inputFormat: z.string().optional(),
  outputFormat: z.string().optional(),
  constraints: z.string().optional(),
  starterCode: z.string(),
  solutionCode: z.string(),
  solutionExplanation: z.string().default(""),
  setupSql: z.string().optional(),
  timeLimitMs: z.number().int().min(500).max(10000).default(2000),
  memoryLimitMb: z.number().int().min(64).max(512).default(256),
  xpReward: z.number().int().min(1).max(10000).optional(),
  moneyReward: z.number().int().min(0).max(100000).optional(),
  isPublished: z.boolean().default(true),
  testCases: z.array(testCaseSchema).default([]),
});

export async function POST(req: Request) {
  const auth = await requireGameMaster();
  if ("response" in auth) return auth.response;

  const parsed = createSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid challenge data" }, { status: 400 });
  }

  const lang = await prisma.language.findUnique({ where: { slug: parsed.data.languageSlug } });
  if (!lang) return NextResponse.json({ error: "Invalid language" }, { status: 400 });

  const rewardCfg = await prisma.rewardConfig.findUnique({ where: { difficulty: parsed.data.difficulty } });
  const code = parsed.data.code?.trim() || generateShortCode(`CH-${lang.slug.slice(0, 2).toUpperCase()}`);
  const slug = `${slugify(parsed.data.title)}-${Math.random().toString(36).slice(2, 6)}`;

  const challenge = await prisma.challenge.create({
    data: {
      code,
      slug,
      languageId: lang.id,
      title: parsed.data.title,
      difficulty: parsed.data.difficulty,
      topic: parsed.data.topic,
      descriptionMarkdown: parsed.data.descriptionMarkdown,
      inputFormat: parsed.data.inputFormat ?? null,
      outputFormat: parsed.data.outputFormat ?? null,
      constraints: parsed.data.constraints ?? null,
      starterCode: parsed.data.starterCode,
      solutionCode: parsed.data.solutionCode,
      solutionExplanation: parsed.data.solutionExplanation,
      setupSql: parsed.data.setupSql ?? null,
      timeLimitMs: parsed.data.timeLimitMs,
      memoryLimitMb: parsed.data.memoryLimitMb,
      xpReward: parsed.data.xpReward ?? rewardCfg?.xpReward ?? 10,
      moneyReward: parsed.data.moneyReward ?? rewardCfg?.moneyReward ?? 100,
      isPublished: parsed.data.isPublished,
      createdById: auth.user.id,
      testCases: {
        create: parsed.data.testCases.map((tc, i) => ({
          input: tc.input,
          expectedOutput: tc.expectedOutput,
          isHidden: tc.isHidden,
          description: tc.description ?? null,
          sortOrder: i + 1,
        })),
      },
    },
    include: { language: true, testCases: true },
  });

  await recordAuditLog({
    actorId: auth.user.id,
    action: "CHALLENGE_CREATED",
    targetType: "Challenge",
    targetId: challenge.id,
    details: { code: challenge.code, title: challenge.title, difficulty: challenge.difficulty },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ challenge }, { status: 201 });
}

const patchSchema = z.object({
  id: z.string().min(1),
  isPublished: z.boolean().optional(),
  title: z.string().optional(),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD", "EXPERT"]).optional(),
  xpReward: z.number().int().min(1).optional(),
  moneyReward: z.number().int().min(0).optional(),
  timeLimitMs: z.number().int().min(500).max(10000).optional(),
  memoryLimitMb: z.number().int().min(64).max(512).optional(),
});

export async function PATCH(req: Request) {
  const auth = await requireGameMaster();
  if ("response" in auth) return auth.response;

  const parsed = patchSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });

  const { id, ...data } = parsed.data;
  const updated = await prisma.challenge.update({ where: { id }, data });

  await recordAuditLog({
    actorId: auth.user.id,
    action: "CHALLENGE_UPDATED",
    targetType: "Challenge",
    targetId: id,
    details: data,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ challenge: updated });
}

export async function DELETE(req: Request) {
  const auth = await requireGameMaster();
  if ("response" in auth) return auth.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Challenge id required" }, { status: 400 });

  await prisma.challenge.delete({ where: { id } });
  await recordAuditLog({
    actorId: auth.user.id,
    action: "CHALLENGE_DELETED",
    targetType: "Challenge",
    targetId: id,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}
