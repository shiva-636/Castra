import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireAuth, verifyPassword } from "@/lib/auth";

const updateSchema = z.object({
  bio: z.string().max(400).optional(),
  country: z.string().max(60).optional(),
  avatarUrl: z.string().max(300).optional(),
  preferredLanguage: z.enum(["c", "cpp", "python", "java", "javascript", "sql", "html", "css"]).optional(),
  theme: z.enum(["light", "dark"]).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).max(128).optional(),
});

export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;

  const parsed = updateSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid settings" }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  if (parsed.data.bio !== undefined) data.bio = parsed.data.bio;
  if (parsed.data.country !== undefined) data.country = parsed.data.country;
  if (parsed.data.avatarUrl !== undefined) data.avatarUrl = parsed.data.avatarUrl || null;
  if (parsed.data.preferredLanguage) data.preferredLanguage = parsed.data.preferredLanguage;
  if (parsed.data.theme) data.theme = parsed.data.theme;

  if (parsed.data.newPassword) {
    if (!parsed.data.currentPassword) {
      return NextResponse.json({ error: "Current password is required to set a new password." }, { status: 400 });
    }
    const dbUser = await prisma.user.findUniqueOrThrow({ where: { id: auth.user.id } });
    const ok = await verifyPassword(parsed.data.currentPassword, dbUser.passwordHash);
    if (!ok) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
    }
    data.passwordHash = await hashPassword(parsed.data.newPassword);
  }

  const updated = await prisma.user.update({
    where: { id: auth.user.id },
    data,
    select: {
      id: true,
      username: true,
      bio: true,
      country: true,
      avatarUrl: true,
      preferredLanguage: true,
      theme: true,
      emailVerifiedAt: true,
    },
  });

  return NextResponse.json({ user: updated });
}
