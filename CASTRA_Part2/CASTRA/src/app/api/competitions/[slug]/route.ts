import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireAuth } from "@/lib/auth";
import { pushNotification } from "@/lib/rewards";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();

  const competition = await prisma.competition.findFirst({
    where: { OR: [{ slug }, { id: slug }] },
    include: {
      challenges: {
        orderBy: { sortOrder: "asc" },
        include: {
          challenge: {
            include: { language: { select: { slug: true, name: true, color: true, icon: true } } },
          },
        },
      },
      participants: {
        include: {
          user: { select: { id: true, username: true, playerCode: true, profile: { select: { level: true } } } },
        },
        orderBy: [{ score: "desc" }, { penaltySeconds: "asc" }, { registeredAt: "asc" }],
      },
    },
  });

  if (!competition) return NextResponse.json({ error: "Competition not found" }, { status: 404 });

  const isRegistered = Boolean(user && competition.participants.some((p) => p.userId === user.id));
  return NextResponse.json({ competition, isRegistered });
}

export async function POST(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;
  const { slug } = await params;

  const competition = await prisma.competition.findFirst({
    where: { OR: [{ slug }, { id: slug }] },
    include: { _count: { select: { participants: true } } },
  });
  if (!competition) return NextResponse.json({ error: "Competition not found" }, { status: 404 });
  if (competition.status === "ENDED") {
    return NextResponse.json({ error: "Competition has already ended." }, { status: 400 });
  }
  if (competition._count.participants >= competition.maxParticipants) {
    return NextResponse.json({ error: "Competition is full." }, { status: 400 });
  }

  const entry = await prisma.competitionParticipant.upsert({
    where: { competitionId_userId: { competitionId: competition.id, userId: auth.user.id } },
    update: {},
    create: { competitionId: competition.id, userId: auth.user.id },
  });

  await pushNotification({
    userId: auth.user.id,
    type: "COMPETITION",
    title: `Registered: ${competition.title}`,
    message: "You are registered. Solve competition challenges to climb the live standings.",
    link: `/competitions/${competition.slug}`,
  });

  return NextResponse.json({ entry, registered: true });
}
