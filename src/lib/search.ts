import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { leads } from "@/db/schema";
import { isBroad, type Area } from "./area";
import { upsertPlaces } from "./leads";
import { searchOsm } from "./osm";
import { searchPlaces } from "./places";
import { SEGMENTOS } from "./places-data";
import { tryConsume } from "./quota";

export type SearchOutcome = { created: number; existing: number; broad: boolean } | { error: "cota" };

async function clearDemo(db: Db) {
  await db.delete(leads).where(eq(leads.isDemo, true));
}

/** Busca um ramo no Google, com controle de cota. */
export async function runSearch(
  db: Db,
  segment: string,
  area: Area,
  opts: { apiKey: string; limit: number; fetchImpl?: typeof fetch; maxPages?: number },
): Promise<SearchOutcome> {
  const { places, calls } = await searchPlaces(segment, area, opts.apiKey, {
    fetchImpl: opts.fetchImpl,
    maxPages: opts.maxPages,
    canCall: () => tryConsume(db, 1, opts.limit),
  });
  if (calls === 0) return { error: "cota" };
  await clearDemo(db);
  const r = await upsertPlaces(db, places, { segment });
  return { ...r, broad: isBroad(area) };
}

export const MAX_SEGMENTS = 20;

/** Lista de ramos a buscar: a informada (limpa e sem repetidos) ou, se vazia, todos os ramos da lista. */
export function resolveSegments(input: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of input) {
    const s = raw.trim();
    if (!s || seen.has(s.toLowerCase())) continue;
    seen.add(s.toLowerCase());
    out.push(s);
  }
  return out.length ? out.slice(0, MAX_SEGMENTS) : [...SEGMENTOS];
}

export type ManyOutcome = {
  created: number;
  existing: number;
  source: "google" | "osm";
  broad: boolean;
  segments: number;
  quotaReached: boolean;
};

/**
 * Busca vários ramos na mesma área.
 * Sem chave do Google: uma consulta só no OpenStreetMap (grátis, sem cota).
 * Com chave: uma busca por ramo no Google; com mais de um ramo, 1 página (até 20 negócios) por ramo.
 */
export async function runSearchMany(
  db: Db,
  segmentsInput: string[],
  area: Area,
  opts: { apiKey: string | undefined; limit: number; fetchImpl?: typeof fetch },
): Promise<ManyOutcome> {
  const segments = resolveSegments(segmentsInput);
  const broad = isBroad(area);

  if (!opts.apiKey) {
    const places = await searchOsm(segments, area, { fetchImpl: opts.fetchImpl });
    await clearDemo(db);
    const r = await upsertPlaces(db, places, { segment: segments[0] });
    return { ...r, source: "osm", broad, segments: segments.length, quotaReached: false };
  }

  const apiKey = opts.apiKey;
  const maxPages = segments.length > 1 ? 1 : undefined;
  const out: ManyOutcome = { created: 0, existing: 0, source: "google", broad, segments: 0, quotaReached: false };
  for (const segment of segments) {
    const r = await runSearch(db, segment, area, { apiKey, limit: opts.limit, fetchImpl: opts.fetchImpl, maxPages });
    if ("error" in r) {
      out.quotaReached = true;
      break;
    }
    out.created += r.created;
    out.existing += r.existing;
    out.segments++;
  }
  return out;
}
