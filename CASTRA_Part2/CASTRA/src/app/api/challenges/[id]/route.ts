import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();

  const challenge = await prisma.challenge.findFirst({
    where: {
      OR: [{ id }, { slug: id }, { code: id }],
    },
    include: {
      language: true,
      testCases: {
        where: { isHidden: false },
        orderBy: { sortOrder: "asc" },
        select: { id: true, input: true, expectedOutput: true, description: true, sortOrder: true },
      },
    },
  });

  if (!challenge || (!challenge.isPublished && user?.role !== "GAME_MASTER")) {
    return NextResponse.json({ error: "Challenge not found" }, { status: 404 });
  }

  const [hiddenCount, completion, submissions] = await Promise.all([
    prisma.testCase.count({ where: { challengeId: challenge.id, isHidden: true } }),
    user
      ? prisma.challengeCompletion.findUnique({
          where: { userId_challengeId: { userId: user.id, challengeId: challenge.id } },
        })
      : Promise.resolve(null),
    user
      ? prisma.submission.findMany({
          where: { userId: user.id, challengeId: challenge.id },
          orderBy: { createdAt: "desc" },
          take: 20,
          select: {
            id: true,
            mode: true,
            status: true,
            passedTests: true,
            totalTests: true,
            executionTimeMs: true,
            memoryUsedKb: true,
            isFirstAccepted: true,
            engineUsed: true,
            createdAt: true,
          },
        })
      : Promise.resolve([]),
  ]);

  const canViewSolution = Boolean(completion) || user?.role === "GAME_MASTER";

  return NextResponse.json({
    challenge: {
      id: challenge.id,
      code: challenge.code,
      slug: challenge.slug,
      title: challenge.title,
      difficulty: challenge.difficulty,
      topic: challenge.topic,
      descriptionMarkdown: challenge.descriptionMarkdown,
      inputFormat: challenge.inputFormat,
      outputFormat: challenge.outputFormat,
      constraints: challenge.constraints,
      examplesJson: challenge.examplesJson,
      starterCode: challenge.starterCode,
      setupSql: challenge.setupSql,
      evalConfigJson: challenge.evalConfigJson,
      timeLimitMs: challenge.timeLimitMs,
      memoryLimitMb: challenge.memoryLimitMb,
      xpReward: challenge.xpReward,
      moneyReward: challenge.moneyReward,
      isDaily: challenge.isDaily,
      solvedCount: challenge.solvedCount,
      attemptCount: challenge.attemptCount,
      language: challenge.language,
      sampleTestCases: challenge.testCases,
      hiddenTestCount: hiddenCount,
      solved: Boolean(completion),
      solutionExplanation: canViewSolution ? challenge.solutionExplanation : null,
      solutionCode: canViewSolution ? challenge.solutionCode : null,
    },
    submissions,
  });
}
