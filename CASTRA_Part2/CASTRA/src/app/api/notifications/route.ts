import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;

  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: auth.user.id },
      orderBy: { createdAt: "desc" },
      take: 60,
    }),
    prisma.notification.count({ where: { userId: auth.user.id, isRead: false } }),
  ]);

  return NextResponse.json({ notifications, unreadCount });
}

const markSchema = z.object({
  id: z.string().optional(),
  markAll: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;

  const parsed = markSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  if (parsed.data.markAll) {
    await prisma.notification.updateMany({ where: { userId: auth.user.id, isRead: false }, data: { isRead: true } });
  } else if (parsed.data.id) {
    await prisma.notification.updateMany({ where: { id: parsed.data.id, userId: auth.user.id }, data: { isRead: true } });
  }

  return NextResponse.json({ ok: true });
}
