import { eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { usage } from "@/db/schema";

export function monthKey(d = new Date()): string {
  return d.toISOString().slice(0, 7);
}

export function monthlyLimit(): number {
  const n = Number(process.env.MONTHLY_SEARCH_LIMIT);
  return Number.isFinite(n) && n > 0 ? n : 800;
}

/** Reserva n chamadas do mês se couberem no limite. Feito numa única instrução, sem corrida. */
export async function tryConsume(db: Db, n: number, limit: number, month = monthKey()): Promise<boolean> {
  if (n > limit) return false;
  const rows = await db
    .insert(usage)
    .values({ month, calls: n })
    .onConflictDoUpdate({
      target: usage.month,
      set: { calls: sql`${usage.calls} + ${n}` },
      setWhere: sql`${usage.calls} + ${n} <= ${limit}`,
    })
    .returning({ calls: usage.calls });
  return rows.length > 0;
}

export async function currentUsage(db: Db, month = monthKey()): Promise<number> {
  const [row] = await db.select().from(usage).where(eq(usage.month, month));
  return row?.calls ?? 0;
}
