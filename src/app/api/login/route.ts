import { NextResponse } from "next/server";
import { safeEqual } from "@/lib/safe-equal";
import { createSession, SESSION_COOKIE, SESSION_DAYS } from "@/lib/session";

export async function POST(req: Request) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || !process.env.APP_PASSWORD) {
    return NextResponse.json({ error: "A senha ainda não foi definida na Vercel (variável APP_PASSWORD)." }, { status: 500 });
  }
  const body = (await req.json().catch(() => ({}))) as { password?: unknown };
  const password = typeof body.password === "string" ? body.password : "";
  if (!safeEqual(password, process.env.APP_PASSWORD)) {
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: "Senha incorreta." }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await createSession(secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  return res;
}
