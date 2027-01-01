import { NextResponse } from "next/server";
import { requireGameMaster } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const auth = await requireGameMaster();
  if ("response" in auth) return auth.response;

  const [
    totalPlayers,
    suspendedPlayers,
    totalChallenges,
    publishedChallenges,
    totalSubmissions,
    acceptedSubmissions,
    activeBattles,
    activeCompetitions,
    totalWalletCredits,
    recentAuditLogs,
    flaggedTransactions,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "PLAYER" } }),
    prisma.user.count({ where: { status: "SUSPENDED" } }),
    prisma.challenge.count(),
    prisma.challenge.count({ where: { isPublished: true } }),
    prisma.submission.count({ where: { mode: "SUBMIT" } }),
    prisma.submission.count({ where: { mode: "SUBMIT", status: "ACCEPTED" } }),
    prisma.battle.count({ where: { status: { in: ["WAITING", "ACTIVE"] } } }),
    prisma.competition.count({ where: { status: { in: ["REGISTRATION", "ACTIVE"] } } }),
    prisma.walletTransaction.aggregate({ where: { type: "CREDIT" }, _sum: { amount: true } }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
      include: { actor: { select: { username: true } } },
    }),
    prisma.walletTransaction.findMany({
      where: { OR: [{ flagged: true }, { amount: { gte: 1000 } }] },
      orderBy: { createdAt: "desc" },
      take: 15,
      include: { user: { select: { username: true, playerCode: true } } },
    }),
  ]);

  return NextResponse.json({
    stats: {
      totalPlayers,
      suspendedPlayers,
      totalChallenges,
      publishedChallenges,
      totalSubmissions,
      acceptedSubmissions,
      acceptanceRate: totalSubmissions > 0 ? Number(((acceptedSubmissions / totalSubmissions) * 100).toFixed(1)) : 0,
      activeBattles,
      activeCompetitions,
      totalMoneyDistributed: totalWalletCredits._sum.amount ?? 0,
    },
    recentAuditLogs,
    flaggedTransactions,
  });
}
