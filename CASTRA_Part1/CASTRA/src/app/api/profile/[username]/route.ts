import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: Request, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;

  const user = await prisma.user.findFirst({
    where: { OR: [{ username: { equals: username, mode: "insensitive" } }, { playerCode: username }] },
    select: {
      id: true,
      username: true,
      playerCode: true,
      role: true,
      avatarUrl: true,
      bio: true,
      country: true,
      preferredLanguage: true,
      createdAt: true,
      profile: true,
      userAchievements: {
        where: { unlocked: true },
        include: { achievement: true },
        orderBy: { unlockedAt: "desc" },
      },
      battleParticipations: {
        include: {
          battle: {
            select: {
              id: true,
              code: true,
              title: true,
              languageSlug: true,
              difficulty: true,
              status: true,
              winnerId: true,
              completedAt: true,
            },
          },
        },
        orderBy: { joinedAt: "desc" },
        take: 15,
      },
    },
  });

  if (!user) return NextResponse.json({ error: "Player not found" }, { status: 404 });

  const [languages, completions] = await Promise.all([
    prisma.language.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.challengeCompletion.findMany({
      where: { userId: user.id },
      select: { challenge: { select: { language: { select: { slug: true } } } } },
    }),
  ]);

  const langCount = new Map<string, number>();
  completions.forEach((c) => {
    const s = c.challenge.language.slug;
    langCount.set(s, (langCount.get(s) ?? 0) + 1);
  });

  return NextResponse.json({
    player: user,
    languageProficiency: languages.map((l) => ({
      slug: l.slug,
      name: l.name,
      color: l.color,
      solved: langCount.get(l.slug) ?? 0,
    })),
  });
}
