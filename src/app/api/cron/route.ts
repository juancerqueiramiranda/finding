import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { runDaily } from "@/lib/daily";
import { monthlyLimit } from "@/lib/quota";
import { checkPassword } from "@/lib/session";

export const maxDuration = 60;

/** Chamado pela Vercel uma vez por dia (ver vercel.json). */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization") ?? "";
  if (!secret || !checkPassword(auth, `Bearer ${secret}`)) {
    return NextResponse.json({ error: "não autorizado" }, { status: 401 });
  }
  const r = await runDaily(getDb(), { apiKey: process.env.GOOGLE_PLACES_API_KEY, limit: monthlyLimit() });
  return NextResponse.json(r);
}
