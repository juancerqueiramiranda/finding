import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { savedSearches } from "@/db/schema";
import { runSaved } from "@/lib/daily";
import { monthlyLimit } from "@/lib/quota";

export const maxDuration = 60;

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

/** "Buscar agora": roda essa busca salva na hora, sem esperar a rotina das 7h. */
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const id = await idOf(ctx);
  if (id === null) return NextResponse.json({ error: "id inválido" }, { status: 400 });
  const db = getDb();
  const [s] = await db.select().from(savedSearches).where(eq(savedSearches.id, id));
  if (!s) return NextResponse.json({ error: "Essa busca não existe mais." }, { status: 404 });
  try {
    const r = await runSaved(db, s, { apiKey: process.env.GOOGLE_PLACES_API_KEY, limit: monthlyLimit() });
    if (r.segments === 0 && r.quotaReached) {
      return NextResponse.json(
        { error: "O limite de buscas do mês acabou. Ele volta no dia 1º ou pode ser ajustado em MONTHLY_SEARCH_LIMIT." },
        { status: 409 },
      );
    }
    return NextResponse.json(r);
  } catch (e) {
    return NextResponse.json({ error: `A busca falhou: ${(e as Error).message}` }, { status: 502 });
  }
}
