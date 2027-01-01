import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  attachSessionCookie,
  createSession,
  generateOpaqueToken,
  getClientIp,
  hashPassword,
  hashToken,
  verifyCsrfOrigin,
} from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { buildCastraEmailHtml, sendEmail } from "@/lib/email";
import { generatePlayerCode } from "@/lib/utils";
import { pushNotification } from "@/lib/rewards";

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(24, "Username must be at most 24 characters")
    .regex(/^[a-zA-Z0-9_]+$/, "Only letters, numbers, and underscores are allowed"),
  email: z.string().trim().email("Please provide a valid email address").max(160),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
  preferredLanguage: z.enum(["c", "cpp", "python", "java", "javascript", "sql", "html", "css"]).optional(),
});

export async function POST(req: Request) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const limit = await checkRateLimit(`auth:register:${ip}`, Number(process.env.RATE_LIMIT_AUTH_PER_MIN || "15"));
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many registration attempts. Please try again shortly." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const username = parsed.data.username;

  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email }, { username: { equals: username, mode: "insensitive" } }],
    },
    select: { email: true, username: true },
  });

  if (existing) {
    return NextResponse.json(
      { error: existing.email === email ? "An account with this email already exists." : "Username is already taken." },
      { status: 409 }
    );
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const count = await prisma.user.count();
  let playerCode = generatePlayerCode(count + 1001);
  if (await prisma.user.findUnique({ where: { playerCode } })) {
    playerCode = generatePlayerCode();
  }

  const user = await prisma.user.create({
    data: {
      playerCode,
      email,
      username,
      passwordHash,
      role: "PLAYER",
      status: "ACTIVE",
      preferredLanguage: parsed.data.preferredLanguage ?? "python",
      profile: { create: { level: 1 } },
      wallet: { create: { balance: 0, lifetimeEarned: 0 } },
    },
    select: {
      id: true,
      playerCode: true,
      email: true,
      username: true,
      role: true,
      preferredLanguage: true,
    },
  });

  // Create email verification token
  const rawVerify = generateOpaqueToken(32);
  await prisma.emailVerificationToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(rawVerify),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
  const verifyUrl = `${appUrl}/verify-email?token=${encodeURIComponent(rawVerify)}`;
  await sendEmail({
    to: email,
    subject: "Verify your CASTRA account",
    html: buildCastraEmailHtml(
      "Welcome to CASTRA",
      [
        `Hello <strong>${username}</strong>, your player ID is <code>${playerCode}</code>.`,
        "Confirm your email address to activate full account recovery and competition notifications.",
      ],
      { label: "Verify Email Address", url: verifyUrl }
    ),
    text: `Welcome to CASTRA, ${username}! Verify your email: ${verifyUrl}`,
  }).catch(() => {});

  await pushNotification({
    userId: user.id,
    type: "SYSTEM",
    title: "Welcome to CASTRA",
    message: `Your player ID is ${playerCode}. Complete your first challenge in the Practice Arena to earn XP and unlock First Blood.`,
    link: "/practice",
  });

  const { rawToken, expiresAt } = await createSession(user.id, {
    userAgent: req.headers.get("user-agent"),
    ipAddress: ip,
  });

  const res = NextResponse.json({ user, verifyUrlPreview: process.env.ENABLE_DEV_OUTBOX === "true" ? verifyUrl : undefined }, { status: 201 });
  attachSessionCookie(res, rawToken, expiresAt);
  return res;
}
