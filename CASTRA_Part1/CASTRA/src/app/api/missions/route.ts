import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { getPeriodKey } from "@/lib/utils";
import { grantAtomicReward } from "@/lib/rewards";

export async function GET() {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;

  const [missions, userMissions] = await Promise.all([
    prisma.mission.findMany({ where: { isActive: true }, orderBy: [{ type: "asc" }, { xpReward: "asc" }] }),
    prisma.userMission.findMany({ where: { userId: auth.user.id } }),
  ]);

  const enriched = missions.map((m) => {
    const periodKey =
      m.type === "DAILY"
        ? getPeriodKey("DAILY")
        : m.type === "WEEKLY" || m.type === "LANGUAGE"
        ? getPeriodKey("WEEKLY")
        : "ALL";
    const um = userMissions.find((u) => u.missionId === m.id && u.periodKey === periodKey);
    return {
      ...m,
      periodKey,
      progress: um?.progress ?? 0,
      completed: um?.completed ?? false,
      claimed: um?.claimed ?? false,
    };
  });

  return NextResponse.json({ missions: enriched });
}

const claimSchema = z.object({ missionId: z.string().min(1), periodKey: z.string().min(1) });

export async function POST(req: Request) {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;

  const parsed = claimSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const um = await prisma.userMission.findUnique({
    where: {
      userId_missionId_periodKey: {
        userId: auth.user.id,
        missionId: parsed.data.missionId,
        periodKey: parsed.data.periodKey,
      },
    },
    include: { mission: true },
  });

  if (!um || !um.completed) {
    return NextResponse.json({ error: "Mission not yet completed." }, { status: 400 });
  }
  if (um.claimed) {
    return NextResponse.json({ error: "Mission reward already claimed." }, { status: 409 });
  }

  const reward = await grantAtomicReward({
    userId: auth.user.id,
    xp: um.mission.xpReward,
    money: um.mission.moneyReward,
    source: "MISSION",
    sourceId: um.mission.id,
    idempotencyKey: `mission:${auth.user.id}:${um.mission.id}:${um.periodKey}`,
    note: `Mission claimed: ${um.mission.title}`,
  });

  await prisma.userMission.update({
    where: { id: um.id },
    data: { claimed: true, claimedAt: new Date() },
  });

  return NextResponse.json({ ok: true, rewardGranted: reward.granted, xpAwarded: um.mission.xpReward, moneyAwarded: um.mission.moneyReward });
}
