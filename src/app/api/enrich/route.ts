import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { leads } from "@/db/schema";
import { checkSite } from "@/lib/enrich";
import { applyEnrichment } from "@/lib/leads";

export const maxDuration = 30;

export async function POST(req: Request) {
  const { id } = (await req.json().catch(() => ({}))) as { id?: unknown };
  if (typeof id !== "number") return NextResponse.json({ error: "id inválido" }, { status: 400 });
  const db = getDb();
  const [lead] = await db.select().from(leads).where(eq(leads.id, id));
  if (!lead?.website) return NextResponse.json({ error: "esse lead não tem site" }, { status: 404 });
  await applyEnrichment(db, id, await checkSite(lead.website));
  return NextResponse.json({ ok: true });
}
