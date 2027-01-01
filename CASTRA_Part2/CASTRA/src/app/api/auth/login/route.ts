import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  attachSessionCookie,
  createSession,
  getClientIp,
  verifyCsrfOrigin,
  verifyPassword,
} from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Email or username is required"),
  password: z.string().min(1, "Password is required"),
});

export async function POST(req: Request) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const limit = await checkRateLimit(`auth:login:${ip}`, Number(process.env.RATE_LIMIT_AUTH_PER_MIN || "15"));
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many login attempts. Please wait a minute." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid credentials" }, { status: 400 });
  }

  const id = parsed.data.identifier.toLowerCase();
  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: id }, { username: { equals: parsed.data.identifier, mode: "insensitive" } }],
    },
    include: { profile: true },
  });

  if (!user) {
    return NextResponse.json({ error: "Invalid email/username or password" }, { status: 401 });
  }

  const valid = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!valid) {
    return NextResponse.json({ error: "Invalid email/username or password" }, { status: 401 });
  }

  if (user.status === "SUSPENDED") {
    return NextResponse.json({ error: "This account has been suspended. Contact a Game Master." }, { status: 403 });
  }

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

  const { rawToken, expiresAt } = await createSession(user.id, {
    userAgent: req.headers.get("user-agent"),
    ipAddress: ip,
  });

  const res = NextResponse.json({
    user: {
      id: user.id,
      playerCode: user.playerCode,
      email: user.email,
      username: user.username,
      role: user.role,
      theme: user.theme,
      preferredLanguage: user.preferredLanguage,
      emailVerifiedAt: user.emailVerifiedAt,
      profile: user.profile,
    },
  });
  attachSessionCookie(res, rawToken, expiresAt);
  return res;
}
