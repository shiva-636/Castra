import { NextResponse } from "next/server";
import { requireGameMaster, getClientIp } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import { slugify } from "@/lib/utils";

export async function GET() {
  const auth = await requireGameMaster();
  if ("response" in auth) return auth.response;

  const [rewardConfigs, levels, seasons, missions, announcements, walletTransactions] = await Promise.all([
    prisma.rewardConfig.findMany({ orderBy: { xpReward: "asc" } }),
    prisma.levelConfig.findMany({ orderBy: { level: "asc" } }),
    prisma.season.findMany({ orderBy: { startsAt: "desc" } }),
    prisma.mission.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.announcement.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.walletTransaction.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      include: { user: { select: { username: true, playerCode: true } } },
    }),
  ]);

  return NextResponse.json({ rewardConfigs, levels, seasons, missions, announcements, walletTransactions });
}

export async function POST(req: Request) {
  const auth = await requireGameMaster();
  if ("response" in auth) return auth.response;
  const body = await req.json().catch(() => ({}));
  const ip = getClientIp(req);

  if (body.action === "updateReward") {
    const updated = await prisma.rewardConfig.update({
      where: { difficulty: body.difficulty },
      data: {
        xpReward: Number(body.xpReward),
        moneyReward: Number(body.moneyReward),
        updatedById: auth.user.id,
      },
    });
    await recordAuditLog({ actorId: auth.user.id, action: "REWARD_CONFIG_UPDATED", targetType: "RewardConfig", targetId: updated.difficulty, details: body, ipAddress: ip });
    return NextResponse.json({ rewardConfig: updated });
  }

  if (body.action === "createAnnouncement") {
    const ann = await prisma.announcement.create({
      data: {
        title: String(body.title || "").slice(0, 140),
        body: String(body.body || "").slice(0, 2000),
        level: ["INFO", "SUCCESS", "WARNING"].includes(body.level) ? body.level : "INFO",
        authorId: auth.user.id,
        isPublished: true,
      },
    });
    await recordAuditLog({ actorId: auth.user.id, action: "ANNOUNCEMENT_CREATED", targetType: "Announcement", targetId: ann.id, details: { title: ann.title }, ipAddress: ip });
    return NextResponse.json({ announcement: ann }, { status: 201 });
  }

  if (body.action === "createSeason") {
    const season = await prisma.season.create({
      data: {
        slug: `${slugify(body.name || "season")}-${Math.random().toString(36).slice(2, 5)}`,
        name: String(body.name),
        description: String(body.description || "Competitive CASTRA season"),
        status: body.status || "UPCOMING",
        startsAt: new Date(body.startsAt),
        endsAt: new Date(body.endsAt),
      },
    });
    await recordAuditLog({ actorId: auth.user.id, action: "SEASON_CREATED", targetType: "Season", targetId: season.id, details: { name: season.name }, ipAddress: ip });
    return NextResponse.json({ season }, { status: 201 });
  }

  if (body.action === "createMission") {
    const mission = await prisma.mission.create({
      data: {
        slug: `${slugify(body.title || "mission")}-${Math.random().toString(36).slice(2, 5)}`,
        title: String(body.title),
        description: String(body.description),
        type: body.type || "DAILY",
        targetMetric: body.targetMetric || "CHALLENGES_ANY",
        targetValue: Math.max(1, Number(body.targetValue || 1)),
        languageSlug: body.languageSlug || null,
        xpReward: Math.max(5, Number(body.xpReward || 20)),
        moneyReward: Math.max(0, Number(body.moneyReward || 150)),
        isActive: true,
      },
    });
    await recordAuditLog({ actorId: auth.user.id, action: "MISSION_CREATED", targetType: "Mission", targetId: mission.id, details: { title: mission.title }, ipAddress: ip });
    return NextResponse.json({ mission }, { status: 201 });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
