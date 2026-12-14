import { eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { LEAD_STATUSES, leads, type LeadStatus } from "@/db/schema";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "id inválido" }, { status: 400 });
  const body = (await req.json().catch(() => ({}))) as { status?: unknown; notes?: unknown };
  const set: { status?: LeadStatus; notes?: string } = {};
  if (body.status !== undefined) {
    if (!LEAD_STATUSES.includes(body.status as LeadStatus)) {
      return NextResponse.json({ error: "status inválido" }, { status: 400 });
    }
    set.status = body.status as LeadStatus;
  }
  if (body.notes !== undefined) {
    if (typeof body.notes !== "string") return NextResponse.json({ error: "anotações inválidas" }, { status: 400 });
    set.notes = body.notes.slice(0, 5000);
  }
  if (Object.keys(set).length === 0) return NextResponse.json({ error: "nada para salvar" }, { status: 400 });
  const rows = await getDb()
    .update(leads)
    .set({ ...set, updatedAt: sql`now()` })
    .where(eq(leads.id, id))
    .returning({ id: leads.id });
  if (rows.length === 0) return NextResponse.json({ error: "lead não encontrado" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
