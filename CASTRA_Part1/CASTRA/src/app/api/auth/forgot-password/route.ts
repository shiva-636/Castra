import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { generateOpaqueToken, getClientIp, hashToken } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { buildCastraEmailHtml, sendEmail } from "@/lib/email";

const schema = z.object({ email: z.string().trim().email() });

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const limit = await checkRateLimit(`auth:forgot:${ip}`, 10);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a valid email address" }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  let resetUrlPreview: string | undefined;

  if (user) {
    const raw = generateOpaqueToken(32);
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(raw),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
    const url = `${appUrl}/reset-password?token=${encodeURIComponent(raw)}`;
    if (process.env.ENABLE_DEV_OUTBOX === "true") resetUrlPreview = url;

    await sendEmail({
      to: user.email,
      subject: "Reset your CASTRA password",
      html: buildCastraEmailHtml(
        "Password Reset Request",
        [
          `We received a request to reset the password for <strong>${user.username}</strong>.`,
          "This link expires in 60 minutes. If you did not request this, you can safely ignore this message.",
        ],
        { label: "Reset Password", url }
      ),
      text: `Reset your CASTRA password: ${url}`,
    }).catch(() => {});
  }

  return NextResponse.json({
    ok: true,
    message: "If an account exists with that email, a password reset link has been sent.",
    resetUrlPreview,
  });
}
