import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;

  const [wallet, walletTransactions, xpTransactions, rewardConfigs, levels, profile] = await Promise.all([
    prisma.wallet.upsert({
      where: { userId: auth.user.id },
      update: {},
      create: { userId: auth.user.id },
    }),
    prisma.walletTransaction.findMany({
      where: { userId: auth.user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.xpTransaction.findMany({
      where: { userId: auth.user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.rewardConfig.findMany({ orderBy: { xpReward: "asc" } }),
    prisma.levelConfig.findMany({ orderBy: { level: "asc" } }),
    prisma.playerProfile.findUnique({ where: { userId: auth.user.id } }),
  ]);

  return NextResponse.json({ wallet, walletTransactions, xpTransactions, rewardConfigs, levels, profile });
}
