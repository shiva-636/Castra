import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";
import type { Role, UserStatus } from "@prisma/client";

export const SESSION_COOKIE_NAME = "castra_session";
const SESSION_TTL_HOURS = Number(process.env.SESSION_TTL_HOURS || "168");

export interface SessionUser {
  id: string;
  playerCode: string;
  email: string;
  username: string;
  role: Role;
  status: UserStatus;
  emailVerifiedAt: Date | null;
  avatarUrl: string | null;
  bio: string | null;
  country: string | null;
  preferredLanguage: string;
  theme: string;
  createdAt: Date;
  profile: {
    level: number;
    totalXp: number;
    seasonalXp: number;
    walletBalance: number;
    challengesCompleted: number;
    totalSubmissions: number;
    acceptedSubmissions: number;
    accuracy: number;
    currentStreak: number;
    longestStreak: number;
    battleWins: number;
    battleLosses: number;
    battleDraws: number;
    globalRank: number | null;
    weeklyRank: number | null;
    monthlyRank: number | null;
    seasonalRank: number | null;
  } | null;
}

export function hashToken(raw: string): string {
  const secret = process.env.SESSION_SECRET || "castra-dev-secret-change-in-production";
  return crypto.createHmac("sha256", secret).update(raw).digest("hex");
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(
  userId: string,
  meta?: { userAgent?: string | null; ipAddress?: string | null }
): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000);

  await prisma.session.create({
    data: {
      tokenHash,
      userId,
      expiresAt,
      userAgent: meta?.userAgent?.slice(0, 255) ?? null,
      ipAddress: meta?.ipAddress?.slice(0, 64) ?? null,
    },
  });

  return { rawToken, expiresAt };
}

export function attachSessionCookie(res: NextResponse, rawToken: string, expiresAt: Date) {
  res.cookies.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function revokeCurrentSession() {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return;
  const tokenHash = hashToken(raw);
  await prisma.session.deleteMany({ where: { tokenHash } });
}

export async function getUserFromRawToken(rawToken: string | undefined | null): Promise<SessionUser | null> {
  if (!rawToken) return null;
  const tokenHash = hashToken(rawToken);

  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          playerCode: true,
          email: true,
          username: true,
          role: true,
          status: true,
          emailVerifiedAt: true,
          avatarUrl: true,
          bio: true,
          country: true,
          preferredLanguage: true,
          theme: true,
          createdAt: true,
          profile: {
            select: {
              level: true,
              totalXp: true,
              seasonalXp: true,
              walletBalance: true,
              challengesCompleted: true,
              totalSubmissions: true,
              acceptedSubmissions: true,
              accuracy: true,
              currentStreak: true,
              longestStreak: true,
              battleWins: true,
              battleLosses: true,
              battleDraws: true,
              globalRank: true,
              weeklyRank: true,
              monthlyRank: true,
              seasonalRank: true,
            },
          },
        },
      },
    },
  });

  if (!session) return null;
  if (session.expiresAt.getTime() < Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }
  if (session.user.status === "SUSPENDED") return null;
  return session.user;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    return await getUserFromRawToken(raw);
  } catch {
    return null;
  }
}

export async function requireAuth(): Promise<{ user: SessionUser } | { response: NextResponse }> {
  const user = await getCurrentUser();
  if (!user) {
    return { response: NextResponse.json({ error: "Authentication required" }, { status: 401 }) };
  }
  return { user };
}

export async function requireGameMaster(): Promise<{ user: SessionUser } | { response: NextResponse }> {
  const user = await getCurrentUser();
  if (!user) {
    return { response: NextResponse.json({ error: "Authentication required" }, { status: 401 }) };
  }
  if (user.role !== "GAME_MASTER") {
    return { response: NextResponse.json({ error: "Game Master privileges required" }, { status: 403 }) };
  }
  return { user };
}

export function verifyCsrfOrigin(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;
  const origin = req.headers.get("origin");
  if (!origin) return true; // Non-browser clients / same-origin fetch without Origin header
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (!host) return true;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim().slice(0, 64);
  return req.headers.get("x-real-ip")?.slice(0, 64) || "local";
}
