import { and, eq, isNotNull, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { leads, savedSearches, type SavedSearch } from "@/db/schema";
import { checkSite, type SiteCheck } from "./enrich";
import { applyEnrichment } from "./leads";
import { runSearchMany, type ManyOutcome } from "./search";
import { decodeSavedSegments } from "./validate";

export { ALL_SEGMENTS_LABEL } from "./validate";

export const ENRICH_BATCH = 15;

export type DailyResult = { searches: number; created: number; enriched: number; quotaReached: boolean; errors: string[] };

/**
 * Roda uma busca salva agora e marca a data. Usada pela rotina das 7h e pelo botão "Buscar agora".
 * Se a cota já tinha acabado antes de começar, não marca a data (nada foi buscado).
 */
export async function runSaved(
  db: Db,
  s: SavedSearch,
  opts: { apiKey: string | undefined; limit: number; fetchImpl?: typeof fetch },
): Promise<ManyOutcome> {
  const r = await runSearchMany(db, decodeSavedSegments(s.segment), s, opts);
  if (r.segments > 0 || !r.quotaReached) {
    await db.update(savedSearches).set({ lastRunAt: sql`now()` }).where(eq(savedSearches.id, s.id));
  }
  return r;
}

/** O que roda toda manhã: buscas automáticas ligadas e depois a análise dos sites pendentes. */
export async function runDaily(
  db: Db,
  opts: { apiKey: string | undefined; limit: number; check?: (url: string) => Promise<SiteCheck>; fetchImpl?: typeof fetch },
): Promise<DailyResult> {
  const result: DailyResult = { searches: 0, created: 0, enriched: 0, quotaReached: false, errors: [] };
  const check = opts.check ?? ((url: string) => checkSite(url));

  const active = await db.select().from(savedSearches).where(eq(savedSearches.active, true));
  for (const s of active) {
    try {
      const r = await runSaved(db, s, opts);
      if (r.segments === 0 && r.quotaReached) {
        result.quotaReached = true;
        break;
      }
      result.searches++;
      result.created += r.created;
      if (r.quotaReached) {
        result.quotaReached = true;
        break;
      }
    } catch (e) {
      result.errors.push(`${s.segment}: ${(e as Error).message}`);
    }
  }

  const pending = await db
    .select({ id: leads.id, website: leads.website })
    .from(leads)
    .where(and(eq(leads.siteStatus, "pendente"), isNotNull(leads.website)))
    .orderBy(leads.id)
    .limit(ENRICH_BATCH);
  const outcomes = await Promise.allSettled(
    pending.map(async (l) => applyEnrichment(db, l.id, await check(l.website!))),
  );
  result.enriched = outcomes.filter((o) => o.status === "fulfilled").length;
  return result;
}
