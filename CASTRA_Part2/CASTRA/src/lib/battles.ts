import { prisma } from "./prisma";
import { grantAtomicReward, pushNotification, updateUserMissions, evaluateUserAchievements } from "./rewards";
import { getRealtimeHub } from "./realtime";

export async function finalizeBattleIfNeeded(battleId: string) {
  const battle = await prisma.battle.findUnique({
    where: { id: battleId },
    include: {
      participants: {
        include: { user: { select: { id: true, username: true } } },
        orderBy: [{ score: "desc" }, { totalTimeMs: "asc" }, { joinedAt: "asc" }],
      },
    },
  });

  if (!battle || battle.status !== "ACTIVE") return battle;
  const expired = battle.endsAt && battle.endsAt.getTime() <= Date.now();
  if (!expired) return battle;

  const sorted = battle.participants;
  const winner = sorted[0] ?? null;
  const isDraw =
    sorted.length >= 2 && sorted[0].score === sorted[1].score && sorted[0].totalTimeMs === sorted[1].totalTimeMs;

  const updated = await prisma.battle.update({
    where: { id: battleId },
    data: {
      status: "COMPLETED",
      completedAt: new Date(),
      winnerId: isDraw ? null : winner?.userId ?? null,
      winnerTeam: battle.mode === "TEAM" && !isDraw ? winner?.team ?? null : null,
    },
  });

  // Assign ranks & grant verified rewards
  for (let i = 0; i < sorted.length; i++) {
    const p = sorted[i];
    await prisma.battleParticipant.update({
      where: { id: p.id },
      data: { rank: i + 1 },
    });

    if (isDraw) {
      await prisma.playerProfile.updateMany({
        where: { userId: p.userId },
        data: { battleDraws: { increment: 1 } },
      });
      await grantAtomicReward({
        userId: p.userId,
        xp: Math.round(battle.rewardXp / 2),
        money: Math.round(battle.rewardMoney / 2),
        source: "BATTLE",
        sourceId: battle.id,
        idempotencyKey: `battle:${battle.id}:draw:${p.userId}`,
        note: `Draw in battle "${battle.title}"`,
        link: `/battles/${battle.id}`,
      });
    } else if (winner && p.userId === winner.userId && p.score > 0) {
      await prisma.playerProfile.updateMany({
        where: { userId: p.userId },
        data: { battleWins: { increment: 1 } },
      });
      await grantAtomicReward({
        userId: p.userId,
        xp: battle.rewardXp,
        money: battle.rewardMoney,
        source: "BATTLE",
        sourceId: battle.id,
        idempotencyKey: `battle:${battle.id}:win:${p.userId}`,
        note: `Won battle "${battle.title}"`,
        link: `/battles/${battle.id}`,
      });
      await updateUserMissions(p.userId, { battleWin: true });
      await evaluateUserAchievements(p.userId);
    } else {
      await prisma.playerProfile.updateMany({
        where: { userId: p.userId },
        data: { battleLosses: { increment: 1 } },
      });
    }

    await pushNotification({
      userId: p.userId,
      type: "BATTLE_RESULT",
      title: `Battle Finished: ${battle.title}`,
      message: isDraw
        ? "Battle ended in a tie! Participation rewards credited."
        : winner && p.userId === winner.userId
        ? `Victory! You placed #1 with ${Math.round(p.score)} pts.`
        : `Final rank #${i + 1} with ${Math.round(p.score)} pts.`,
      link: `/battles/${battle.id}`,
    });
  }

  getRealtimeHub().emitToRoom(`battle:${battleId}`, "battle:completed", {
    battleId,
    winnerId: updated.winnerId,
    isDraw,
  });

  return updated;
}
