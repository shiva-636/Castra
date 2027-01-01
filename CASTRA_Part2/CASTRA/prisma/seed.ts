import { PrismaClient, Difficulty, MissionType } from "@prisma/client";
import bcrypt from "bcryptjs";
import { SEED_CHALLENGES } from "./seed-data/challenges";
import { SEED_COURSES } from "./seed-data/courses";

const prisma = new PrismaClient();

const LANGUAGES = [
  {
    slug: "python",
    name: "Python",
    monacoId: "python",
    judge0Id: 71,
    icon: "Py",
    color: "#3D6085",
    tagline: "Expressive, rapid algorithmic power",
    description: "Clean syntax and rich standard library ideal for beginners, data structures, dynamic programming, and rapid competition solves.",
    sortOrder: 1,
  },
  {
    slug: "javascript",
    name: "JavaScript",
    monacoId: "javascript",
    judge0Id: 63,
    icon: "JS",
    color: "#B7791F",
    tagline: "Universal language of the modern web",
    description: "Master strings, stacks, async patterns, and Node.js problem solving used across full-stack engineering.",
    sortOrder: 2,
  },
  {
    slug: "c",
    name: "C",
    monacoId: "c",
    judge0Id: 50,
    icon: "C",
    color: "#57534E",
    tagline: "Precision systems & memory discipline",
    description: "Build deep intuition for CPU performance, pointers, heap allocation, integer boundaries, and classic algorithms.",
    sortOrder: 3,
  },
  {
    slug: "cpp",
    name: "C++",
    monacoId: "cpp",
    judge0Id: 54,
    icon: "C++",
    color: "#4B5D7A",
    tagline: "High-speed STL & competitive mastery",
    description: "Combine zero-overhead abstractions with STL containers, graphs, Disjoint Set Union, and shortest path algorithms.",
    sortOrder: 4,
  },
  {
    slug: "java",
    name: "Java",
    monacoId: "java",
    judge0Id: 62,
    icon: "Jv",
    color: "#B4533C",
    tagline: "Structured OOP & rock-solid collections",
    description: "Develop reliable, type-safe solutions powered by HashMap, PriorityQueue, and strong object-oriented fundamentals.",
    sortOrder: 5,
  },
  {
    slug: "sql",
    name: "SQL",
    monacoId: "sql",
    judge0Id: 82,
    icon: "SQL",
    color: "#3E7B5B",
    tagline: "Relational logic & analytical queries",
    description: "Write real SQL queries evaluated against isolated in-memory databases — from JOINs and aggregations to CTEs and window functions.",
    sortOrder: 6,
  },
  {
    slug: "html",
    name: "HTML",
    monacoId: "html",
    judge0Id: null,
    icon: "HTML",
    color: "#C96442",
    tagline: "Semantic markup & accessible structure",
    description: "Author clean, accessible HTML5 documents with live sandboxed browser previews and automated DOM assertions.",
    sortOrder: 7,
  },
  {
    slug: "css",
    name: "CSS",
    monacoId: "css",
    judge0Id: null,
    icon: "CSS",
    color: "#6B5E7A",
    tagline: "Responsive grids & editorial craft",
    description: "Style polished interfaces with live visual previews, Grid/Flexbox layouts, transitions, and automated stylesheet checks.",
    sortOrder: 8,
  },
];

const REWARD_DEFAULTS: Array<{ difficulty: Difficulty; xpReward: number; moneyReward: number }> = [
  { difficulty: "EASY", xpReward: 10, moneyReward: 100 },
  { difficulty: "MEDIUM", xpReward: 25, moneyReward: 250 },
  { difficulty: "HARD", xpReward: 50, moneyReward: 500 },
  { difficulty: "EXPERT", xpReward: 100, moneyReward: 1000 },
];

const LEVEL_TITLES = [
  "Initiate", "Apprentice", "Cadet", "Scout", "Builder",
  "Scripter", "Problem Solver", "Analyst", "Tactician", "Vanguard",
  "Engineer", "Architect", "Centurion", "Specialist", "Strategist",
  "Grand Tactician", "Master", "Praetor", "Champion", "Legend",
  "Oracle", "Tribune", "Immortal", "Sovereign", "Apex",
];

function buildLevels() {
  const levels = [];
  let minXp = 0;
  for (let i = 1; i <= 25; i++) {
    if (i > 1) {
      minXp += (i - 1) * 50 + (i > 10 ? (i - 10) * 40 : 0);
    }
    const palette = ["#78716C", "#57534E", "#3E7B5B", "#3D6085", "#B7791F", "#C96442", "#9A4A2E"];
    levels.push({
      level: i,
      title: LEVEL_TITLES[i - 1] ?? `Tier ${i}`,
      minXp,
      badgeColor: palette[Math.min(Math.floor((i - 1) / 4), palette.length - 1)],
      bonusMoney: i === 1 ? 0 : i * 100,
    });
  }
  return levels;
}

const MISSIONS: Array<{
  slug: string;
  title: string;
  description: string;
  type: MissionType;
  targetMetric: string;
  targetValue: number;
  languageSlug?: string;
  xpReward: number;
  moneyReward: number;
}> = [
  {
    slug: "daily-three-easy",
    title: "Daily Warmup",
    description: "Complete 3 Easy challenges today.",
    type: "DAILY",
    targetMetric: "CHALLENGES_EASY",
    targetValue: 3,
    xpReward: 25,
    moneyReward: 200,
  },
  {
    slug: "daily-clean-solve",
    title: "Surgical Precision",
    description: "Solve a challenge with zero incorrect submissions beforehand.",
    type: "DAILY",
    targetMetric: "CLEAN_SOLVE",
    targetValue: 1,
    xpReward: 20,
    moneyReward: 150,
  },
  {
    slug: "daily-practice-submit",
    title: "Show Up & Ship",
    description: "Complete any 1 coding challenge today.",
    type: "DAILY",
    targetMetric: "CHALLENGES_ANY",
    targetValue: 1,
    xpReward: 15,
    moneyReward: 100,
  },
  {
    slug: "weekly-python-five",
    title: "Python Sprint",
    description: "Solve 3 Python challenges this week.",
    type: "LANGUAGE",
    targetMetric: "CHALLENGES_LANGUAGE",
    targetValue: 3,
    languageSlug: "python",
    xpReward: 50,
    moneyReward: 400,
  },
  {
    slug: "weekly-win-battle",
    title: "Arena Victor",
    description: "Win 1 competitive battle this week.",
    type: "WEEKLY",
    targetMetric: "BATTLE_WINS",
    targetValue: 1,
    xpReward: 45,
    moneyReward: 350,
  },
  {
    slug: "weekly-sql-query",
    title: "Data Whisperer",
    description: "Solve 2 SQL challenges this week.",
    type: "LANGUAGE",
    targetMetric: "CHALLENGES_LANGUAGE",
    targetValue: 2,
    languageSlug: "sql",
    xpReward: 40,
    moneyReward: 300,
  },
  {
    slug: "special-streak-seven",
    title: "Seven-Day Discipline",
    description: "Maintain an active 7-day coding streak.",
    type: "SPECIAL",
    targetMetric: "STREAK_DAYS",
    targetValue: 7,
    xpReward: 80,
    moneyReward: 750,
  },
  {
    slug: "achievement-polyglot",
    title: "Polyglot Explorer",
    description: "Complete challenges across 4 different programming languages.",
    type: "ACHIEVEMENT",
    targetMetric: "DISTINCT_LANGUAGES",
    targetValue: 4,
    xpReward: 100,
    moneyReward: 900,
  },
];

const ACHIEVEMENTS = [
  {
    slug: "first-blood",
    title: "First Blood",
    description: "Complete your very first verified challenge.",
    icon: "Zap",
    category: "Milestones",
    conditionType: "CHALLENGES_TOTAL",
    conditionValue: 1,
    xpReward: 20,
    moneyReward: 150,
    badgeColor: "#C96442",
  },
  {
    slug: "rising-coder",
    title: "Rising Coder",
    description: "Complete 5 unique challenges.",
    icon: "Flame",
    category: "Milestones",
    conditionType: "CHALLENGES_TOTAL",
    conditionValue: 5,
    xpReward: 40,
    moneyReward: 300,
    badgeColor: "#B7791F",
  },
  {
    slug: "problem-solver",
    title: "Problem Solver",
    description: "Complete 50 unique challenges.",
    icon: "Target",
    category: "Milestones",
    conditionType: "CHALLENGES_TOTAL",
    conditionValue: 50,
    xpReward: 150,
    moneyReward: 1500,
    badgeColor: "#3D6085",
  },
  {
    slug: "code-master",
    title: "Code Master",
    description: "Complete 100 unique challenges.",
    icon: "Crown",
    category: "Milestones",
    conditionType: "CHALLENGES_TOTAL",
    conditionValue: 100,
    xpReward: 300,
    moneyReward: 3000,
    badgeColor: "#9A4A2E",
  },
  {
    slug: "battle-champion",
    title: "Battle Champion",
    description: "Win 10 competitive Arena battles.",
    icon: "Swords",
    category: "Combat",
    conditionType: "BATTLE_WINS",
    conditionValue: 10,
    xpReward: 200,
    moneyReward: 2000,
    badgeColor: "#B4433C",
  },
  {
    slug: "first-victory",
    title: "First Victory",
    description: "Win your first Arena battle.",
    icon: "Trophy",
    category: "Combat",
    conditionType: "BATTLE_WINS",
    conditionValue: 1,
    xpReward: 40,
    moneyReward: 350,
    badgeColor: "#C96442",
  },
  {
    slug: "streak-starter",
    title: "Momentum",
    description: "Maintain a 7-day coding streak.",
    icon: "CalendarCheck",
    category: "Consistency",
    conditionType: "STREAK_DAYS",
    conditionValue: 7,
    xpReward: 60,
    moneyReward: 500,
    badgeColor: "#3E7B5B",
  },
  {
    slug: "streak-master",
    title: "Streak Master",
    description: "Maintain a 30-day coding streak.",
    icon: "Award",
    category: "Consistency",
    conditionType: "STREAK_DAYS",
    conditionValue: 30,
    xpReward: 250,
    moneyReward: 2500,
    badgeColor: "#3E7B5B",
  },
  {
    slug: "python-specialist",
    title: "Python Specialist",
    description: "Complete 50 Python challenges.",
    icon: "Code2",
    category: "Mastery",
    conditionType: "LANGUAGE_TOTAL",
    conditionValue: 50,
    languageSlug: "python",
    xpReward: 200,
    moneyReward: 2000,
    badgeColor: "#3D6085",
  },
  {
    slug: "all-rounder",
    title: "All-Rounder",
    description: "Complete at least one challenge in all 8 languages.",
    icon: "Globe",
    category: "Mastery",
    conditionType: "DISTINCT_LANGUAGES",
    conditionValue: 8,
    xpReward: 250,
    moneyReward: 2500,
    badgeColor: "#6B5E7A",
  },
  {
    slug: "sql-architect",
    title: "SQL Architect",
    description: "Complete 3 SQL challenges.",
    icon: "Database",
    category: "Mastery",
    conditionType: "LANGUAGE_TOTAL",
    conditionValue: 3,
    languageSlug: "sql",
    xpReward: 60,
    moneyReward: 500,
    badgeColor: "#3E7B5B",
  },
  {
    slug: "lesson-scholar",
    title: "Scholar",
    description: "Complete 5 lessons in the Learning Hub.",
    icon: "BookOpen",
    category: "Learning",
    conditionType: "LESSONS_COMPLETED",
    conditionValue: 5,
    xpReward: 50,
    moneyReward: 400,
    badgeColor: "#B7791F",
  },
];

async function main() {
  console.log("Seeding CASTRA database...");

  // 1. Languages
  const langMap = new Map<string, string>();
  for (const lang of LANGUAGES) {
    const saved = await prisma.language.upsert({
      where: { slug: lang.slug },
      update: lang,
      create: lang,
    });
    langMap.set(lang.slug, saved.id);
  }
  console.log(`  ✔ ${LANGUAGES.length} languages`);

  // 2. Reward configs
  const rewardMap = new Map<Difficulty, { xpReward: number; moneyReward: number }>();
  for (const cfg of REWARD_DEFAULTS) {
    await prisma.rewardConfig.upsert({
      where: { difficulty: cfg.difficulty },
      update: {},
      create: cfg,
    });
    const active = await prisma.rewardConfig.findUniqueOrThrow({ where: { difficulty: cfg.difficulty } });
    rewardMap.set(cfg.difficulty, { xpReward: active.xpReward, moneyReward: active.moneyReward });
  }
  console.log(`  ✔ ${REWARD_DEFAULTS.length} reward configs`);

  // 3. Level configs
  for (const lvl of buildLevels()) {
    await prisma.levelConfig.upsert({
      where: { level: lvl.level },
      update: lvl,
      create: lvl,
    });
  }
  console.log("  ✔ 25 level tiers");

  // 4. Game Master Account (configurable via env, documented in README)
  const gmEmail = process.env.SEED_GM_EMAIL || "gm@castra.local";
  const gmPassword = process.env.SEED_GM_PASSWORD || "CastraGM#2026";
  const gmHash = await bcrypt.hash(gmPassword, 12);

  const gm = await prisma.user.upsert({
    where: { email: gmEmail },
    update: {},
    create: {
      playerCode: "CST-000001",
      email: gmEmail,
      username: "gamemaster",
      passwordHash: gmHash,
      role: "GAME_MASTER",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
      bio: "Chief Game Master & Platform Architect of CASTRA.",
      preferredLanguage: "python",
      profile: { create: { level: 1 } },
      wallet: { create: { balance: 0, lifetimeEarned: 0 } },
    },
  });
  console.log(`  ✔ Game Master account ready (${gmEmail})`);

  // 5. Challenges & Test Cases
  const challengeIdByCode = new Map<string, string>();
  for (const ch of SEED_CHALLENGES) {
    const languageId = langMap.get(ch.languageSlug);
    if (!languageId) continue;
    const reward = rewardMap.get(ch.difficulty)!;

    const existing = await prisma.challenge.findUnique({ where: { code: ch.code } });
    const record = existing
      ? await prisma.challenge.update({
          where: { id: existing.id },
          data: {
            title: ch.title,
            topic: ch.topic,
            descriptionMarkdown: ch.descriptionMarkdown,
            inputFormat: ch.inputFormat ?? null,
            outputFormat: ch.outputFormat ?? null,
            constraints: ch.constraints ?? null,
            examplesJson: ch.examples as any,
            starterCode: ch.starterCode,
            solutionCode: ch.solutionCode,
            solutionExplanation: ch.solutionExplanation,
            setupSql: ch.setupSql ?? null,
            evalConfigJson: (ch.evalConfig ?? null) as any,
            isDaily: Boolean(ch.isDaily),
            dailyDate: ch.isDaily ? new Date() : null,
          },
        })
      : await prisma.challenge.create({
          data: {
            code: ch.code,
            slug: ch.slug,
            languageId,
            title: ch.title,
            difficulty: ch.difficulty,
            topic: ch.topic,
            descriptionMarkdown: ch.descriptionMarkdown,
            inputFormat: ch.inputFormat ?? null,
            outputFormat: ch.outputFormat ?? null,
            constraints: ch.constraints ?? null,
            examplesJson: ch.examples as any,
            starterCode: ch.starterCode,
            solutionCode: ch.solutionCode,
            solutionExplanation: ch.solutionExplanation,
            setupSql: ch.setupSql ?? null,
            evalConfigJson: (ch.evalConfig ?? null) as any,
            timeLimitMs: ch.timeLimitMs ?? 2000,
            memoryLimitMb: ch.memoryLimitMb ?? 256,
            xpReward: reward.xpReward,
            moneyReward: reward.moneyReward,
            isPublished: true,
            isDaily: Boolean(ch.isDaily),
            dailyDate: ch.isDaily ? new Date() : null,
            createdById: gm.id,
          },
        });

    challengeIdByCode.set(ch.code, record.id);

    const existingCases = await prisma.testCase.count({ where: { challengeId: record.id } });
    if (existingCases === 0) {
      await prisma.testCase.createMany({
        data: ch.testCases.map((tc, idx) => ({
          challengeId: record.id,
          input: tc.input,
          expectedOutput: tc.expectedOutput,
          isHidden: tc.isHidden,
          sortOrder: idx + 1,
          description: tc.description ?? null,
        })),
      });
    }
  }
  console.log(`  ✔ ${SEED_CHALLENGES.length} challenges across 8 languages`);

  // 6. Courses & Lessons
  for (let i = 0; i < SEED_COURSES.length; i++) {
    const c = SEED_COURSES[i];
    const languageId = langMap.get(c.languageSlug);
    if (!languageId) continue;
    const course = await prisma.course.upsert({
      where: { slug: c.slug },
      update: {
        title: c.title,
        summary: c.summary,
        difficulty: c.difficulty,
        estimatedMinutes: c.estimatedMinutes,
        sortOrder: i + 1,
      },
      create: {
        slug: c.slug,
        languageId,
        title: c.title,
        summary: c.summary,
        difficulty: c.difficulty,
        estimatedMinutes: c.estimatedMinutes,
        isPublished: true,
        sortOrder: i + 1,
      },
    });

    for (let j = 0; j < c.lessons.length; j++) {
      const l = c.lessons[j];
      const challengeId = l.challengeCode ? challengeIdByCode.get(l.challengeCode) ?? null : null;
      await prisma.lesson.upsert({
        where: { courseId_slug: { courseId: course.id, slug: l.slug } },
        update: {
          title: l.title,
          kind: l.kind,
          contentMarkdown: l.contentMarkdown,
          codeExample: l.codeExample ?? null,
          challengeId,
          quizJson: (l.quiz ?? null) as any,
          xpReward: l.xpReward,
          sortOrder: j + 1,
        },
        create: {
          courseId: course.id,
          slug: l.slug,
          title: l.title,
          kind: l.kind,
          contentMarkdown: l.contentMarkdown,
          codeExample: l.codeExample ?? null,
          challengeId,
          quizJson: (l.quiz ?? null) as any,
          xpReward: l.xpReward,
          sortOrder: j + 1,
          isPublished: true,
        },
      });
    }
  }
  console.log(`  ✔ ${SEED_COURSES.length} courses with structured lessons`);

  // 7. Missions
  for (const m of MISSIONS) {
    await prisma.mission.upsert({
      where: { slug: m.slug },
      update: m,
      create: m,
    });
  }
  console.log(`  ✔ ${MISSIONS.length} missions`);

  // 8. Achievements
  for (const a of ACHIEVEMENTS) {
    await prisma.achievement.upsert({
      where: { slug: a.slug },
      update: a,
      create: a,
    });
  }
  console.log(`  ✔ ${ACHIEVEMENTS.length} achievements`);

  // 9. Active Season
  const now = new Date();
  const seasonEnd = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
  await prisma.season.upsert({
    where: { slug: "season-1-foundations" },
    update: {},
    create: {
      slug: "season-1-foundations",
      name: "Season I: Citadel Foundations",
      description: "The inaugural competitive season of CASTRA. Climb the seasonal ladder across all eight languages without affecting all-time XP.",
      status: "ACTIVE",
      startsAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
      endsAt: seasonEnd,
      rewardsJson: [
        { rank: "1st Place", xp: 1000, money: 10000, badge: "Citadel Sovereign" },
        { rank: "2nd Place", xp: 600, money: 6000, badge: "First Warden" },
        { rank: "3rd Place", xp: 350, money: 3500, badge: "Iron Vanguard" },
      ],
    },
  });
  console.log("  ✔ Active Season I");

  // 10. Competitions
  const comp1 = await prisma.competition.upsert({
    where: { slug: "winter-algorithm-cup" },
    update: {},
    create: {
      slug: "winter-algorithm-cup",
      title: "CASTRA Winter Algorithm Cup",
      description: "A multi-language problem-solving championship featuring Python, C++, JavaScript, and SQL challenges. All submissions are strictly verified by the judging engine.",
      rules: "1. Original code only.\n2. Ties broken by total penalty time.\n3. Unlimited retries allowed during the active window.",
      status: "ACTIVE",
      startsAt: new Date(now.getTime() - 6 * 60 * 60 * 1000),
      endsAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
      registrationClosesAt: new Date(now.getTime() + 6 * 24 * 60 * 60 * 1000),
      prizePoolMoney: 10000,
      prizePoolXp: 1200,
      isPublished: true,
      createdById: gm.id,
    },
  });

  const compChallengeCodes = ["CH-PY-001", "CH-PY-002", "CH-JS-002", "CH-SQL-002"];
  for (let i = 0; i < compChallengeCodes.length; i++) {
    const cid = challengeIdByCode.get(compChallengeCodes[i]);
    if (!cid) continue;
    await prisma.competitionChallenge.upsert({
      where: { competitionId_challengeId: { competitionId: comp1.id, challengeId: cid } },
      update: {},
      create: { competitionId: comp1.id, challengeId: cid, points: (i + 1) * 100, sortOrder: i + 1 },
    });
  }

  const comp2 = await prisma.competition.upsert({
    where: { slug: "web-craft-sprint" },
    update: {},
    create: {
      slug: "web-craft-sprint",
      title: "Frontend Craft Sprint (HTML & CSS)",
      description: "Showcase semantic HTML5 and modern responsive CSS craftsmanship evaluated via live preview and automated DOM/AST rules.",
      rules: "All semantic accessibility and CSS layout assertions must pass for full credit.",
      status: "REGISTRATION",
      startsAt: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000),
      endsAt: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000),
      prizePoolMoney: 4000,
      prizePoolXp: 500,
      isPublished: true,
      createdById: gm.id,
    },
  });

  for (const [idx, code] of ["CH-HTML-001", "CH-CSS-001", "CH-CSS-002"].entries()) {
    const cid = challengeIdByCode.get(code);
    if (!cid) continue;
    await prisma.competitionChallenge.upsert({
      where: { competitionId_challengeId: { competitionId: comp2.id, challengeId: cid } },
      update: {},
      create: { competitionId: comp2.id, challengeId: cid, points: 100, sortOrder: idx + 1 },
    });
  }
  console.log("  ✔ 2 competitions seeded");

  // 11. Announcements
  const existingAnnouncement = await prisma.announcement.count();
  if (existingAnnouncement === 0) {
    await prisma.announcement.createMany({
      data: [
        {
          title: "Welcome to Season I: Citadel Foundations",
          body: "All eight programming languages are now live in the Practice Arena and Learning Hub. Every challenge awards verified XP and virtual currency on first completion.",
          level: "INFO",
          isPublished: true,
          authorId: gm.id,
        },
        {
          title: "CASTRA Winter Algorithm Cup is Open",
          body: "Register directly from the Competitions tab to compete on the live leaderboard across Python, JavaScript, and SQL problems.",
          level: "SUCCESS",
          isPublished: true,
          authorId: gm.id,
        },
      ],
    });
  }
  console.log("  ✔ Platform announcements");

  console.log("CASTRA seed complete!");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
