import { Prisma, type NotificationType, type RewardSource } from "@prisma/client";
import { prisma } from "./prisma";
import { getPeriodKey } from "./utils";
import { getRealtimeHub } from "./realtime";

export interface GrantRewardResult {
  granted: boolean;
  xpAwarded: number;
  moneyAwarded: number;
  leveledUp: boolean;
  newLevel: number;
  previousLevel: number;
  unlockedAchievements: Array<{ slug: string; title: string; xpReward: number }>;
}

export async function pushNotification(params: {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  metadata?: Record<string, unknown>;
}) {
  const notif = await prisma.notification.create({
    data: {
      userId: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      link: params.link ?? null,
      metadataJson: (params.metadata ?? null) as any,
    },
  });
  getRealtimeHub().emitToUser(params.userId, "notification", notif);
  return notif;
}

async function computeLevelForXp(tx: Prisma.TransactionClient, totalXp: number) {
  const lvl = await tx.levelConfig.findFirst({
    where: { minXp: { lte: totalXp } },
    orderBy: { level: "desc" },
  });
  return lvl?.level ?? 1;
}

export async function grantAtomicReward(params: {
  userId: string;
  xp: number;
  money: number;
  source: RewardSource;
  sourceId?: string;
  idempotencyKey: string;
  note: string;
  link?: string;
  incrementChallenges?: boolean;
}): Promise<{ granted: boolean; leveledUp: boolean; newLevel: number; previousLevel: number }> {
  try {
    const result = await prisma.$transaction(async (tx) => {
      // Idempotency guard — check both XP & wallet ledgers
      const existingXp = await tx.xpTransaction.findUnique({ where: { idempotencyKey: params.idempotencyKey } });
      if (existingXp) {
        return { granted: false, leveledUp: false, newLevel: 1, previousLevel: 1, bonusMoney: 0 };
      }

      const activeSeason = await tx.season.findFirst({
        where: { status: "ACTIVE" },
        orderBy: { startsAt: "desc" },
      });

      const profile = await tx.playerProfile.upsert({
        where: { userId: params.userId },
        update: {},
        create: { userId: params.userId },
      });

      const previousLevel = profile.level;
      const newTotalXp = profile.totalXp + params.xp;
      const newSeasonalXp = profile.seasonalXp + params.xp;
      const newLevel = await computeLevelForXp(tx, newTotalXp);
      const leveledUp = newLevel > previousLevel;

      let levelBonus = 0;
      if (leveledUp) {
        const crossed = await tx.levelConfig.findMany({
          where: { level: { gt: previousLevel, lte: newLevel } },
        });
        levelBonus = crossed.reduce((acc, c) => acc + c.bonusMoney, 0);
      }

      if (params.xp > 0) {
        await tx.xpTransaction.create({
          data: {
            userId: params.userId,
            amount: params.xp,
            source: params.source,
            sourceId: params.sourceId ?? null,
            idempotencyKey: params.idempotencyKey,
            note: params.note,
            seasonId: activeSeason?.id ?? null,
          },
        });
      }

      const wallet = await tx.wallet.upsert({
        where: { userId: params.userId },
        update: {},
        create: { userId: params.userId, balance: 0, lifetimeEarned: 0 },
      });

      const totalCredit = params.money + levelBonus;
      const newBalance = wallet.balance + totalCredit;

      if (totalCredit > 0) {
        await tx.wallet.update({
          where: { id: wallet.id },
          data: {
            balance: newBalance,
            lifetimeEarned: { increment: totalCredit },
          },
        });

        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            userId: params.userId,
            amount: totalCredit,
            balanceAfter: newBalance,
            type: "CREDIT",
            source: params.source,
            sourceId: params.sourceId ?? null,
            idempotencyKey: `${params.idempotencyKey}:wallet`,
            note: levelBonus > 0 ? `${params.note} (+$${levelBonus} level-up bonus)` : params.note,
          },
        });
      }

      // Streak calculation
      const todayUtc = new Date();
      todayUtc.setUTCHours(0, 0, 0, 0);
      let nextStreak = profile.currentStreak;
      if (params.incrementChallenges || params.source === "CHALLENGE") {
        if (!profile.lastActiveDate) {
          nextStreak = 1;
        } else {
          const last = new Date(profile.lastActiveDate);
          last.setUTCHours(0, 0, 0, 0);
          const diffDays = Math.round((todayUtc.getTime() - last.getTime()) / 86400000);
          if (diffDays === 1) nextStreak = profile.currentStreak + 1;
          else if (diffDays > 1) nextStreak = 1;
        }
      }

      await tx.playerProfile.update({
        where: { userId: params.userId },
        data: {
          level: newLevel,
          totalXp: newTotalXp,
          seasonalXp: newSeasonalXp,
          walletBalance: newBalance,
          currentStreak: nextStreak,
          longestStreak: Math.max(profile.longestStreak, nextStreak),
          lastActiveDate: params.incrementChallenges ? new Date() : profile.lastActiveDate,
          ...(params.incrementChallenges ? { challengesCompleted: { increment: 1 } } : {}),
        },
      });

      return { granted: true, leveledUp, newLevel, previousLevel, bonusMoney: levelBonus };
    });

    if (result.granted && result.leveledUp) {
      await pushNotification({
        userId: params.userId,
        type: "LEVEL_UP",
        title: `Level ${result.newLevel} Reached`,
        message: `You advanced from Level ${result.previousLevel} to Level ${result.newLevel}${result.bonusMoney > 0 ? ` and earned $${result.bonusMoney} bonus.` : "."}`,
        link: "/profile",
      });
    }

    return result;
  } catch (err: any) {
    // Unique constraint violation on idempotencyKey means duplicate request was safely rejected
    if (err?.code === "P2002") {
      return { granted: false, leveledUp: false, newLevel: 1, previousLevel: 1 };
    }
    throw err;
  }
}

export async function processSubmissionOutcome(params: {
  userId: string;
  challenge: {
    id: string;
    code: string;
    title: string;
    difficulty: string;
    xpReward: number;
    moneyReward: number;
    language: { slug: string };
  };
  submissionId: string;
  accepted: boolean;
}): Promise<GrantRewardResult> {
  // Always update submission accuracy metrics
  const [totalSubs, acceptedSubs] = await Promise.all([
    prisma.submission.count({ where: { userId: params.userId, mode: "SUBMIT" } }),
    prisma.submission.count({ where: { userId: params.userId, mode: "SUBMIT", status: "ACCEPTED" } }),
  ]);

  const accuracy = totalSubs > 0 ? Number(((acceptedSubs / totalSubs) * 100).toFixed(1)) : 0;

  await prisma.playerProfile.upsert({
    where: { userId: params.userId },
    update: { totalSubmissions: totalSubs, acceptedSubmissions: acceptedSubs, accuracy },
    create: { userId: params.userId, totalSubmissions: totalSubs, acceptedSubmissions: acceptedSubs, accuracy },
  });

  if (!params.accepted) {
    return {
      granted: false,
      xpAwarded: 0,
      moneyAwarded: 0,
      leveledUp: false,
      newLevel: 1,
      previousLevel: 1,
      unlockedAchievements: [],
    };
  }

  // Atomic check-and-create ChallengeCompletion — guarantees a unique challenge rewards a player ONLY ONCE
  let isFirst = false;
  try {
    await prisma.challengeCompletion.create({
      data: {
        userId: params.userId,
        challengeId: params.challenge.id,
        submissionId: params.submissionId,
        rewardGranted: true,
        xpAwarded: params.challenge.xpReward,
        moneyAwarded: params.challenge.moneyReward,
      },
    });
    isFirst = true;
  } catch (err: any) {
    if (err?.code === "P2002") {
      isFirst = false;
    } else {
      throw err;
    }
  }

  if (!isFirst) {
    return {
      granted: false,
      xpAwarded: 0,
      moneyAwarded: 0,
      leveledUp: false,
      newLevel: 1,
      previousLevel: 1,
      unlockedAchievements: [],
    };
  }

  await prisma.submission.update({
    where: { id: params.submissionId },
    data: { isFirstAccepted: true },
  });

  await prisma.challenge.update({
    where: { id: params.challenge.id },
    data: { solvedCount: { increment: 1 } },
  });

  const reward = await grantAtomicReward({
    userId: params.userId,
    xp: params.challenge.xpReward,
    money: params.challenge.moneyReward,
    source: "CHALLENGE",
    sourceId: params.challenge.id,
    idempotencyKey: `challenge:${params.userId}:${params.challenge.id}`,
    note: `Solved ${params.challenge.code} — ${params.challenge.title}`,
    link: `/practice/${params.challenge.id}`,
    incrementChallenges: true,
  });

  await pushNotification({
    userId: params.userId,
    type: "CHALLENGE_COMPLETE",
    title: `Challenge Completed: ${params.challenge.code}`,
    message: `Earned +${params.challenge.xpReward} XP and $${params.challenge.moneyReward} for solving "${params.challenge.title}".`,
    link: `/practice/${params.challenge.id}`,
  });

  // Update missions & achievements
  const wasCleanSolve =
    (await prisma.submission.count({
      where: {
        userId: params.userId,
        challengeId: params.challenge.id,
        mode: "SUBMIT",
        status: { not: "ACCEPTED" },
      },
    })) === 0;

  await updateUserMissions(params.userId, {
    difficulty: params.challenge.difficulty,
    languageSlug: params.challenge.language.slug,
    cleanSolve: wasCleanSolve,
  });

  const unlocked = await evaluateUserAchievements(params.userId);

  return {
    granted: reward.granted,
    xpAwarded: params.challenge.xpReward,
    moneyAwarded: params.challenge.moneyReward,
    leveledUp: reward.leveledUp,
    newLevel: reward.newLevel,
    previousLevel: reward.previousLevel,
    unlockedAchievements: unlocked,
  };
}

export async function updateUserMissions(
  userId: string,
  event: { difficulty?: string; languageSlug?: string; cleanSolve?: boolean; battleWin?: boolean }
) {
  const [missions, profile, distinctLangs] = await Promise.all([
    prisma.mission.findMany({ where: { isActive: true } }),
    prisma.playerProfile.findUnique({ where: { userId } }),
    prisma.challengeCompletion.findMany({
      where: { userId },
      select: { challenge: { select: { language: { select: { slug: true } } } } },
    }),
  ]);

  const langSet = new Set(distinctLangs.map((d) => d.challenge.language.slug));

  for (const m of missions) {
    const periodKey =
      m.type === "DAILY"
        ? getPeriodKey("DAILY")
        : m.type === "WEEKLY" || m.type === "LANGUAGE"
        ? getPeriodKey("WEEKLY")
        : "ALL";

    let increment = 0;
    let absolute: number | null = null;

    if (m.targetMetric === "CHALLENGES_ANY" && event.difficulty) increment = 1;
    if (m.targetMetric === "CHALLENGES_EASY" && event.difficulty === "EASY") increment = 1;
    if (m.targetMetric === "CLEAN_SOLVE" && event.cleanSolve) increment = 1;
    if (m.targetMetric === "CHALLENGES_LANGUAGE" && event.languageSlug === m.languageSlug) increment = 1;
    if (m.targetMetric === "BATTLE_WINS" && event.battleWin) increment = 1;
    if (m.targetMetric === "STREAK_DAYS") absolute = profile?.currentStreak ?? 0;
    if (m.targetMetric === "DISTINCT_LANGUAGES") absolute = langSet.size;

    if (increment === 0 && absolute === null) continue;

    const existing = await prisma.userMission.findUnique({
      where: { userId_missionId_periodKey: { userId, missionId: m.id, periodKey } },
    });

    const nextProgress = Math.min(m.targetValue, absolute !== null ? absolute : (existing?.progress ?? 0) + increment);
    const nowComplete = nextProgress >= m.targetValue;

    await prisma.userMission.upsert({
      where: { userId_missionId_periodKey: { userId, missionId: m.id, periodKey } },
      update: {
        progress: nextProgress,
        completed: nowComplete,
        completedAt: nowComplete && !existing?.completed ? new Date() : existing?.completedAt ?? null,
      },
      create: {
        userId,
        missionId: m.id,
        periodKey,
        progress: nextProgress,
        completed: nowComplete,
        completedAt: nowComplete ? new Date() : null,
      },
    });

    if (nowComplete && !existing?.completed) {
      await pushNotification({
        userId,
        type: "MISSION_COMPLETE",
        title: `Mission Complete: ${m.title}`,
        message: `Claim +${m.xpReward} XP and $${m.moneyReward} in the Missions tab.`,
        link: "/missions",
      });
    }
  }
}

export async function evaluateUserAchievements(userId: string) {
  const [achievements, profile, completions, lessonsDone] = await Promise.all([
    prisma.achievement.findMany(),
    prisma.playerProfile.findUnique({ where: { userId } }),
    prisma.challengeCompletion.findMany({
      where: { userId },
      select: { challenge: { select: { language: { select: { slug: true } } } } },
    }),
    prisma.lessonProgress.count({ where: { userId, completed: true } }),
  ]);

  const langCounts = new Map<string, number>();
  for (const c of completions) {
    const slug = c.challenge.language.slug;
    langCounts.set(slug, (langCounts.get(slug) ?? 0) + 1);
  }

  const unlockedList: Array<{ slug: string; title: string; xpReward: number }> = [];

  for (const a of achievements) {
    let progress = 0;
    switch (a.conditionType) {
      case "CHALLENGES_TOTAL":
        progress = completions.length;
        break;
      case "BATTLE_WINS":
        progress = profile?.battleWins ?? 0;
        break;
      case "STREAK_DAYS":
        progress = profile?.longestStreak ?? 0;
        break;
      case "LANGUAGE_TOTAL":
        progress = a.languageSlug ? langCounts.get(a.languageSlug) ?? 0 : 0;
        break;
      case "DISTINCT_LANGUAGES":
        progress = langCounts.size;
        break;
      case "LESSONS_COMPLETED":
        progress = lessonsDone;
        break;
      default:
        progress = 0;
    }

    const capped = Math.min(a.conditionValue, progress);
    const shouldUnlock = progress >= a.conditionValue;

    const existing = await prisma.userAchievement.findUnique({
      where: { userId_achievementId: { userId, achievementId: a.id } },
    });

    if (existing?.unlocked) continue;

    await prisma.userAchievement.upsert({
      where: { userId_achievementId: { userId, achievementId: a.id } },
      update: {
        progress: capped,
        unlocked: shouldUnlock,
        unlockedAt: shouldUnlock ? new Date() : null,
      },
      create: {
        userId,
        achievementId: a.id,
        progress: capped,
        unlocked: shouldUnlock,
        unlockedAt: shouldUnlock ? new Date() : null,
      },
    });

    if (shouldUnlock) {
      await grantAtomicReward({
        userId,
        xp: a.xpReward,
        money: a.moneyReward,
        source: "ACHIEVEMENT",
        sourceId: a.id,
        idempotencyKey: `achievement:${userId}:${a.id}`,
        note: `Achievement unlocked: ${a.title}`,
        link: "/achievements",
      });
      await pushNotification({
        userId,
        type: "ACHIEVEMENT",
        title: `Achievement Unlocked: ${a.title}`,
        message: `${a.description} (+${a.xpReward} XP, +$${a.moneyReward})`,
        link: "/achievements",
      });
      unlockedList.push({ slug: a.slug, title: a.title, xpReward: a.xpReward });
    }
  }

  return unlockedList;
}
