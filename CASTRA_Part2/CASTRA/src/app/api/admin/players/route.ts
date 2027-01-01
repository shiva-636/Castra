import { NextResponse } from "next/server";
import { z } from "zod";
import { requireGameMaster, getClientIp } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";

export async function GET(req: Request) {
  const auth = await requireGameMaster();
  if ("response" in auth) return auth.response;

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();

  const players = await prisma.user.findMany({
    where: q
      ? {
          OR: [
            { username: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { playerCode: { contains: q, mode: "insensitive" } },
          ],
        }
      : {},
    select: {
      id: true,
      playerCode: true,
      username: true,
      email: true,
      role: true,
      status: true,
      emailVerifiedAt: true,
      createdAt: true,
      lastLoginAt: true,
      profile: true,
      _count: { select: { submissions: true, challengeCompletions: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ players });
}

const patchSchema = z.object({
  userId: z.string().min(1),
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional(),
  role: z.enum(["PLAYER", "GAME_MASTER"]).optional(),
});

export async function PATCH(req: Request) {
  const auth = await requireGameMaster();
  if ("response" in auth) return auth.response;

  const parsed = patchSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  if (parsed.data.userId === auth.user.id && parsed.data.status === "SUSPENDED") {
    return NextResponse.json({ error: "You cannot suspend your own account." }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  if (parsed.data.status) data.status = parsed.data.status;
  if (parsed.data.role) data.role = parsed.data.role;

  const updated = await prisma.user.update({
    where: { id: parsed.data.userId },
    data,
    select: { id: true, username: true, role: true, status: true },
  });

  if (parsed.data.status === "SUSPENDED") {
    await prisma.session.deleteMany({ where: { userId: updated.id } });
  }

  await recordAuditLog({
    actorId: auth.user.id,
    action: "PLAYER_UPDATED",
    targetType: "User",
    targetId: updated.id,
    details: data,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ player: updated });
}
