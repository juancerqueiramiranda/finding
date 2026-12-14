import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { savedSearches } from "@/db/schema";

async function idOf(ctx: { params: Promise<{ id: string }> }) {
  const id = Number((await ctx.params).id);
  return Number.isInteger(id) ? id : null;
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const id = await idOf(ctx);
  const { active } = (await req.json().catch(() => ({}))) as { active?: unknown };
  if (id === null || typeof active !== "boolean") return NextResponse.json({ error: "pedido inválido" }, { status: 400 });
  await getDb().update(savedSearches).set({ active }).where(eq(savedSearches.id, id));
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const id = await idOf(ctx);
  if (id === null) return NextResponse.json({ error: "id inválido" }, { status: 400 });
  await getDb().delete(savedSearches).where(eq(savedSearches.id, id));
  return NextResponse.json({ ok: true });
}
