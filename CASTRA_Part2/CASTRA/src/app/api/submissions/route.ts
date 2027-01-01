import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth, verifyCsrfOrigin } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { executeSubmission } from "@/lib/judge";
import { processSubmissionOutcome } from "@/lib/rewards";
import { refreshRankSnapshots } from "@/lib/leaderboard";
import { getRealtimeHub } from "@/lib/realtime";

const submitSchema = z.object({
  challengeId: z.string().min(1),
  sourceCode: z.string().max(100_000),
  mode: z.enum(["RUN", "SUBMIT"]),
  customInput: z.string().max(50_000).optional(),
  battleId: z.string().optional(),
  competitionId: z.string().optional(),
});

export async function POST(req: Request) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const auth = await requireAuth();
  if ("response" in auth) return auth.response;
  const user = auth.user;

  const limit = await checkRateLimit(`execute:${user.id}`, Number(process.env.RATE_LIMIT_EXECUTE_PER_MIN || "20"));
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Execution rate limit reached. Please wait a few seconds before running again." },
      { status: 429 }
    );
  }

  const parsed = submitSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid submission payload" }, { status: 400 });
  }

  const challenge = await prisma.challenge.findUnique({
    where: { id: parsed.data.challengeId },
    include: {
      language: true,
      testCases: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!challenge) {
    return NextResponse.json({ error: "Challenge not found" }, { status: 404 });
  }

  // Execute via isolated judge engine
  const result = await executeSubmission({
    languageSlug: challenge.language.slug,
    sourceCode: parsed.data.sourceCode,
    testCases: challenge.testCases.map((tc) => ({
      id: tc.id,
      input: tc.input,
      expectedOutput: tc.expectedOutput,
      isHidden: tc.isHidden,
      description: tc.description,
    })),
    timeLimitMs: challenge.timeLimitMs,
    memoryLimitMb: challenge.memoryLimitMb,
    setupSql: challenge.setupSql,
    evalConfig: (challenge.evalConfigJson as Record<string, unknown> | null) ?? null,
    customInput: parsed.data.customInput ?? null,
    mode: parsed.data.mode,
  });

  const score =
    result.totalTests > 0 ? Math.round((result.passedTests / result.totalTests) * 100) : result.status === "ACCEPTED" ? 100 : 0;

  const submission = await prisma.submission.create({
    data: {
      userId: user.id,
      challengeId: challenge.id,
      battleId: parsed.data.battleId ?? null,
      competitionId: parsed.data.competitionId ?? null,
      languageSlug: challenge.language.slug,
      sourceCode: parsed.data.sourceCode,
      customInput: parsed.data.customInput ?? null,
      mode: parsed.data.mode,
      status: result.status,
      passedTests: result.passedTests,
      totalTests: result.totalTests,
      executionTimeMs: result.executionTimeMs,
      memoryUsedKb: result.memoryUsedKb,
      stdout: result.stdout.slice(0, 16_000),
      stderr: result.stderr.slice(0, 8_000),
      compileOutput: result.compileOutput.slice(0, 8_000),
      testResultsJson: result.testResults as any,
      score,
      engineUsed: result.engineUsed,
    },
  });

  if (parsed.data.mode === "SUBMIT") {
    await prisma.challenge.update({
      where: { id: challenge.id },
      data: { attemptCount: { increment: 1 } },
    });
  }

  let rewardOutcome = null;
  if (parsed.data.mode === "SUBMIT") {
    rewardOutcome = await processSubmissionOutcome({
      userId: user.id,
      challenge,
      submissionId: submission.id,
      accepted: result.status === "ACCEPTED",
    });

    if (rewardOutcome.granted) {
      await refreshRankSnapshots().catch(() => {});
    }

    // Update Battle Scoreboard if submitted inside a Battle room
    if (parsed.data.battleId) {
      await updateBattleParticipantScore(parsed.data.battleId, user.id);
    }

    // Update Competition Scoreboard if submitted inside a Competition
    if (parsed.data.competitionId) {
      await updateCompetitionParticipantScore(parsed.data.competitionId, user.id);
    }
  }

  return NextResponse.json({
    submissionId: submission.id,
    result,
    score,
    reward: rewardOutcome,
  });
}

async function updateBattleParticipantScore(battleId: string, userId: string) {
  const battle = await prisma.battle.findUnique({
    where: { id: battleId },
    include: { challenges: true },
  });
  if (!battle || battle.status !== "ACTIVE") return;

  const participant = await prisma.battleParticipant.findUnique({
    where: { battleId_userId: { battleId, userId } },
  });
  if (!participant) return;

  const subs = await prisma.submission.findMany({
    where: { battleId, userId, mode: "SUBMIT" },
    orderBy: { createdAt: "asc" },
  });

  let totalScore = 0;
  let solvedCount = 0;
  let totalTimeMs = 0;
  const startMs = battle.startsAt?.getTime() ?? battle.createdAt.getTime();

  for (const link of battle.challenges) {
    const challengeSubs = subs.filter((s) => s.challengeId === link.challengeId);
    const best = challengeSubs.reduce((max, s) => Math.max(max, s.score), 0);
    const accepted = challengeSubs.find((s) => s.status === "ACCEPTED");
    totalScore += (best / 100) * link.points;
    if (accepted) {
      solvedCount++;
      totalTimeMs += Math.max(0, accepted.createdAt.getTime() - startMs);
    }
  }

  await prisma.battleParticipant.update({
    where: { id: participant.id },
    data: {
      score: Number(totalScore.toFixed(1)),
      solvedCount,
      totalTimeMs,
    },
  });

  const board = await prisma.battleParticipant.findMany({
    where: { battleId },
    include: { user: { select: { username: true, playerCode: true } } },
    orderBy: [{ score: "desc" }, { totalTimeMs: "asc" }],
  });

  getRealtimeHub().emitToRoom(`battle:${battleId}`, "battle:scoreboard", { battleId, participants: board });
}

async function updateCompetitionParticipantScore(competitionId: string, userId: string) {
  const comp = await prisma.competition.findUnique({
    where: { id: competitionId },
    include: { challenges: true },
  });
  if (!comp || comp.status !== "ACTIVE") return;

  const entry = await prisma.competitionParticipant.findUnique({
    where: { competitionId_userId: { competitionId, userId } },
  });
  if (!entry) return;

  const subs = await prisma.submission.findMany({
    where: { competitionId, userId, mode: "SUBMIT" },
    orderBy: { createdAt: "asc" },
  });

  let totalScore = 0;
  let solvedCount = 0;
  let penaltySeconds = 0;
  const startMs = comp.startsAt.getTime();

  for (const link of comp.challenges) {
    const challengeSubs = subs.filter((s) => s.challengeId === link.challengeId);
    const best = challengeSubs.reduce((max, s) => Math.max(max, s.score), 0);
    const accepted = challengeSubs.find((s) => s.status === "ACCEPTED");
    totalScore += (best / 100) * link.points;
    if (accepted) {
      solvedCount++;
      const wrongBefore = challengeSubs.filter(
        (s) => s.createdAt.getTime() < accepted.createdAt.getTime() && s.status !== "ACCEPTED"
      ).length;
      penaltySeconds += Math.max(0, Math.round((accepted.createdAt.getTime() - startMs) / 1000)) + wrongBefore * 120;
    }
  }

  await prisma.competitionParticipant.update({
    where: { id: entry.id },
    data: { score: Number(totalScore.toFixed(1)), solvedCount, penaltySeconds },
  });
}
