import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { leads } from "@/db/schema";
import { isBroad, type Area } from "./area";
import { demoPlaces } from "./demo";
import { upsertPlaces } from "./leads";
import { searchPlaces } from "./places";
import { tryConsume } from "./quota";

export type SearchOutcome = { created: number; existing: number; demo: boolean; broad: boolean } | { error: "cota" };

/** Faz uma busca completa: Google (ou exemplo, sem chave), controle de cota e gravação. */
export async function runSearch(
  db: Db,
  segment: string,
  area: Area,
  opts: { apiKey: string | undefined; limit: number; fetchImpl?: typeof fetch },
): Promise<SearchOutcome> {
  const broad = isBroad(area);
  if (!opts.apiKey) {
    const r = await upsertPlaces(db, demoPlaces(segment, area), { segment, isDemo: true });
    return { ...r, demo: true, broad };
  }
  const { places, calls } = await searchPlaces(segment, area, opts.apiKey, {
    fetchImpl: opts.fetchImpl,
    canCall: () => tryConsume(db, 1, opts.limit),
  });
  if (calls === 0) return { error: "cota" };
  await db.delete(leads).where(eq(leads.isDemo, true));
  const r = await upsertPlaces(db, places, { segment });
  return { ...r, demo: false, broad };
}
