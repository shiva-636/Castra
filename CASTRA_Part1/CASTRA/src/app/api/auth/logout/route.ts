import { NextResponse } from "next/server";
import { clearSessionCookie, revokeCurrentSession, verifyCsrfOrigin } from "@/lib/auth";

export async function POST(req: Request) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  await revokeCurrentSession();
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
