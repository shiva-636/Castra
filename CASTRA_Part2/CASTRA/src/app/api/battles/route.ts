import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireAuth } from "@/lib/auth";
import { generateShortCode } from "@/lib/utils";
import { getRealtimeHub } from "@/lib/realtime";

const createSchema = z.object({
  title: z.string().trim().min(3).max(80),
  mode: z.enum(["DUEL", "TEAM", "PRIVATE"]).default("DUEL"),
  visibility: z.enum(["PUBLIC", "PRIVATE"]).default("PUBLIC"),
  languageSlug: z.enum(["c", "cpp", "python", "java", "javascript", "sql", "html", "css"]).default("python"),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD", "EXPERT"]).default("EASY"),
  durationSeconds: z.number().int().min(180).max(7200).default(900),
  challengeCount: z.number().int().min(1).max(3).default(1),
  maxPlayers: z.number().int().min(2).max(12).default(2),
});

export async function GET() {
  const user = await getCurrentUser();
  const [battles, invites] = await Promise.all([
    prisma.battle.findMany({
      where: user
        ? {
            OR: [
              { visibility: "PUBLIC" },
              { createdById: user.id },
              { participants: { some: { userId: user.id } } },
              { invites: { some: { receiverId: user.id } } },
            ],
          }
        : { visibility: "PUBLIC" },
      include: {
        participants: {
          include: { user: { select: { id: true, username: true, playerCode: true } } },
          orderBy: [{ score: "desc" }, { totalTimeMs: "asc" }],
        },
        challenges: {
          include: { challenge: { select: { id: true, code: true, title: true, difficulty: true } } },
        },
        winner: { select: { username: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    user
      ? prisma.battleInvite.findMany({
          where: { receiverId: user.id, status: "PENDING" },
          include: {
            battle: { select: { id: true, code: true, title: true, languageSlug: true, difficulty: true } },
            sender: { select: { username: true } },
          },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
  ]);

  return NextResponse.json({ battles, invites });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;

  const parsed = createSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid battle settings" }, { status: 400 });
  }

  // Pick matching published challenges for the battle
  let candidates = await prisma.challenge.findMany({
    where: {
      isPublished: true,
      language: { slug: parsed.data.languageSlug },
      difficulty: parsed.data.difficulty,
    },
    take: 10,
  });

  if (candidates.length === 0) {
    candidates = await prisma.challenge.findMany({
      where: { isPublished: true, language: { slug: parsed.data.languageSlug } },
      take: 10,
    });
  }
  if (candidates.length === 0) {
    return NextResponse.json({ error: "No published challenges available for this language." }, { status: 400 });
  }

  const selected = candidates.sort(() => Math.random() - 0.5).slice(0, parsed.data.challengeCount);
  const rewardMap = { EASY: [30, 300], MEDIUM: [60, 600], HARD: [100, 1000], EXPERT: [180, 1800] } as const;
  const [rewardXp, rewardMoney] = rewardMap[parsed.data.difficulty];

  const battle = await prisma.battle.create({
    data: {
      code: generateShortCode("BTL"),
      inviteCode: generateShortCode("INV"),
      title: parsed.data.title,
      mode: parsed.data.mode,
      visibility: parsed.data.visibility,
      languageSlug: parsed.data.languageSlug,
      difficulty: parsed.data.difficulty,
      durationSeconds: parsed.data.durationSeconds,
      maxPlayers: parsed.data.mode === "DUEL" ? 2 : parsed.data.maxPlayers,
      rewardXp,
      rewardMoney,
      createdById: auth.user.id,
      participants: {
        create: {
          userId: auth.user.id,
          team: "A",
          isReady: true,
        },
      },
      challenges: {
        create: selected.map((c, idx) => ({ challengeId: c.id, points: 100, sortOrder: idx + 1 })),
      },
    },
    include: {
      participants: { include: { user: { select: { username: true } } } },
      challenges: { include: { challenge: { select: { id: true, code: true, title: true } } } },
    },
  });

  getRealtimeHub().broadcast("battle:created", { id: battle.id, title: battle.title, visibility: battle.visibility });
  return NextResponse.json({ battle }, { status: 201 });
}
