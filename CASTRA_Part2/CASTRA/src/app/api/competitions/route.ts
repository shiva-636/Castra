import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  const competitions = await prisma.competition.findMany({
    where: user?.role === "GAME_MASTER" ? {} : { isPublished: true },
    include: {
      _count: { select: { participants: true, challenges: true } },
      participants: user
        ? { where: { userId: user.id }, select: { id: true, score: true, solvedCount: true } }
        : false,
    },
    orderBy: [{ status: "asc" }, { startsAt: "asc" }],
  });

  return NextResponse.json({
    competitions: competitions.map((c) => ({
      ...c,
      isRegistered: user ? (c.participants as any[])?.length > 0 : false,
    })),
  });
}
