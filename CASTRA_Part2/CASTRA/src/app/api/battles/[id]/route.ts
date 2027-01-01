import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireAuth } from "@/lib/auth";
import { finalizeBattleIfNeeded } from "@/lib/battles";
import { pushNotification } from "@/lib/rewards";
import { getRealtimeHub } from "@/lib/realtime";

const actionSchema = z.object({
  action: z.enum(["join", "ready", "start", "invite", "finish"]),
  inviteCode: z.string().optional(),
  team: z.enum(["A", "B"]).optional(),
  username: z.string().optional(),
});

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await finalizeBattleIfNeeded(id).catch(() => {});

  const battle = await prisma.battle.findFirst({
    where: { OR: [{ id }, { code: id }, { inviteCode: id }] },
    include: {
      createdBy: { select: { id: true, username: true } },
      winner: { select: { id: true, username: true } },
      participants: {
        include: { user: { select: { id: true, username: true, playerCode: true, profile: { select: { level: true } } } } },
        orderBy: [{ score: "desc" }, { totalTimeMs: "asc" }, { joinedAt: "asc" }],
      },
      challenges: {
        orderBy: { sortOrder: "asc" },
        include: {
          challenge: {
            include: {
              language: true,
              testCases: { where: { isHidden: false }, orderBy: { sortOrder: "asc" } },
            },
          },
        },
      },
      invites: {
        include: { receiver: { select: { username: true } } },
      },
    },
  });

  if (!battle) return NextResponse.json({ error: "Battle room not found" }, { status: 404 });

  const user = await getCurrentUser();
  const isParticipant = Boolean(user && battle.participants.some((p) => p.userId === user.id));

  return NextResponse.json({
    battle,
    isParticipant,
  });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;

  const { id } = await params;
  const parsed = actionSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const battle = await prisma.battle.findUnique({
    where: { id },
    include: { participants: true },
  });
  if (!battle) return NextResponse.json({ error: "Battle not found" }, { status: 404 });

  const hub = getRealtimeHub();

  if (parsed.data.action === "join") {
    if (battle.status !== "WAITING") {
      return NextResponse.json({ error: "This battle is no longer accepting players." }, { status: 400 });
    }
    if (battle.visibility === "PRIVATE" && battle.createdById !== auth.user.id) {
      const hasInvite = await prisma.battleInvite.findFirst({
        where: { battleId: battle.id, receiverId: auth.user.id },
      });
      if (!hasInvite && parsed.data.inviteCode !== battle.inviteCode) {
        return NextResponse.json({ error: "Valid invite code required for private room." }, { status: 403 });
      }
    }
    const already = battle.participants.find((p) => p.userId === auth.user.id);
    if (!already) {
      if (battle.participants.length >= battle.maxPlayers) {
        return NextResponse.json({ error: "Battle room is full." }, { status: 400 });
      }
      const nextTeam =
        parsed.data.team ?? (battle.participants.filter((p) => p.team === "A").length <= battle.participants.filter((p) => p.team === "B").length ? "A" : "B");
      await prisma.battleParticipant.create({
        data: { battleId: battle.id, userId: auth.user.id, team: nextTeam, isReady: true },
      });
      await prisma.battleInvite.updateMany({
        where: { battleId: battle.id, receiverId: auth.user.id },
        data: { status: "ACCEPTED" },
      });
    }
  } else if (parsed.data.action === "ready") {
    const p = battle.participants.find((x) => x.userId === auth.user.id);
    if (p) {
      await prisma.battleParticipant.update({ where: { id: p.id }, data: { isReady: !p.isReady } });
    }
  } else if (parsed.data.action === "start") {
    if (battle.createdById !== auth.user.id && auth.user.role !== "GAME_MASTER") {
      return NextResponse.json({ error: "Only the room host can start the battle." }, { status: 403 });
    }
    if (battle.status !== "WAITING") {
      return NextResponse.json({ error: "Battle already started." }, { status: 400 });
    }
    const startsAt = new Date();
    const endsAt = new Date(startsAt.getTime() + battle.durationSeconds * 1000);
    await prisma.battle.update({
      where: { id: battle.id },
      data: { status: "ACTIVE", startsAt, endsAt },
    });
    hub.emitToRoom(`battle:${battle.id}`, "battle:started", { battleId: battle.id, startsAt, endsAt });
  } else if (parsed.data.action === "invite") {
    if (!parsed.data.username) {
      return NextResponse.json({ error: "Username is required to invite a player." }, { status: 400 });
    }
    const target = await prisma.user.findFirst({
      where: { username: { equals: parsed.data.username.trim(), mode: "insensitive" } },
    });
    if (!target) return NextResponse.json({ error: "Player not found." }, { status: 404 });
    if (target.id === auth.user.id) return NextResponse.json({ error: "Cannot invite yourself." }, { status: 400 });

    await prisma.battleInvite.upsert({
      where: { battleId_receiverId: { battleId: battle.id, receiverId: target.id } },
      update: { status: "PENDING" },
      create: { battleId: battle.id, senderId: auth.user.id, receiverId: target.id, status: "PENDING" },
    });
    await pushNotification({
      userId: target.id,
      type: "BATTLE_INVITE",
      title: `Battle Invite from ${auth.user.username}`,
      message: `Join "${battle.title}" (${battle.languageSlug.toUpperCase()} · ${battle.difficulty}).`,
      link: `/battles/${battle.id}`,
    });
  } else if (parsed.data.action === "finish") {
    if (battle.createdById !== auth.user.id && auth.user.role !== "GAME_MASTER") {
      return NextResponse.json({ error: "Only host or Game Master can end a battle early." }, { status: 403 });
    }
    await prisma.battle.update({ where: { id: battle.id }, data: { endsAt: new Date(Date.now() - 1000) } });
    await finalizeBattleIfNeeded(battle.id);
  }

  const updated = await prisma.battle.findUnique({
    where: { id: battle.id },
    include: {
      participants: {
        include: { user: { select: { id: true, username: true, playerCode: true } } },
        orderBy: [{ score: "desc" }, { totalTimeMs: "asc" }],
      },
      winner: { select: { username: true } },
    },
  });

  hub.emitToRoom(`battle:${battle.id}`, "battle:update", { battle: updated });
  return NextResponse.json({ battle: updated });
}
