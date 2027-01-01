import { NextResponse } from "next/server";
import { z } from "zod";
import { requireGameMaster, getClientIp } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import { slugify } from "@/lib/utils";

export async function GET() {
  const auth = await requireGameMaster();
  if ("response" in auth) return auth.response;

  const [competitions, challenges] = await Promise.all([
    prisma.competition.findMany({
      include: {
        challenges: { include: { challenge: { select: { id: true, code: true, title: true } } } },
        _count: { select: { participants: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.challenge.findMany({ where: { isPublished: true }, select: { id: true, code: true, title: true, difficulty: true } }),
  ]);

  return NextResponse.json({ competitions, challenges });
}

const createSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10),
  status: z.enum(["DRAFT", "REGISTRATION", "ACTIVE", "ENDED"]).default("REGISTRATION"),
  startsAt: z.string(),
  endsAt: z.string(),
  prizePoolMoney: z.number().int().min(0).default(2500),
  prizePoolXp: z.number().int().min(0).default(500),
  challengeIds: z.array(z.string()).default([]),
});

export async function POST(req: Request) {
  const auth = await requireGameMaster();
  if ("response" in auth) return auth.response;

  const parsed = createSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid competition" }, { status: 400 });

  const competition = await prisma.competition.create({
    data: {
      slug: `${slugify(parsed.data.title)}-${Math.random().toString(36).slice(2, 6)}`,
      title: parsed.data.title,
      description: parsed.data.description,
      status: parsed.data.status,
      startsAt: new Date(parsed.data.startsAt),
      endsAt: new Date(parsed.data.endsAt),
      prizePoolMoney: parsed.data.prizePoolMoney,
      prizePoolXp: parsed.data.prizePoolXp,
      isPublished: parsed.data.status !== "DRAFT",
      createdById: auth.user.id,
      challenges: {
        create: parsed.data.challengeIds.map((cid, i) => ({ challengeId: cid, points: 100, sortOrder: i + 1 })),
      },
    },
  });

  await recordAuditLog({
    actorId: auth.user.id,
    action: "COMPETITION_CREATED",
    targetType: "Competition",
    targetId: competition.id,
    details: { title: competition.title },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ competition }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireGameMaster();
  if ("response" in auth) return auth.response;
  const body = await req.json().catch(() => ({}));
  if (!body.id) return NextResponse.json({ error: "Competition id required" }, { status: 400 });

  const data: Record<string, unknown> = {};
  if (body.status) data.status = body.status;
  if (typeof body.resultsPublished === "boolean") data.resultsPublished = body.resultsPublished;

  const updated = await prisma.competition.update({ where: { id: body.id }, data });
  await recordAuditLog({
    actorId: auth.user.id,
    action: "COMPETITION_UPDATED",
    targetType: "Competition",
    targetId: body.id,
    details: data,
    ipAddress: getClientIp(req),
  });
  return NextResponse.json({ competition: updated });
}
