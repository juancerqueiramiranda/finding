import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { leads } from "@/db/schema";
import { isBroad, type Area } from "./area";
import { demoPlaces } from "./demo";
import { upsertPlaces } from "./leads";
import { searchPlaces } from "./places";
import { SEGMENTOS } from "./places-data";
import { tryConsume } from "./quota";

export type SearchOutcome = { created: number; existing: number; demo: boolean; broad: boolean } | { error: "cota" };

/** Faz uma busca completa: Google (ou exemplo, sem chave), controle de cota e gravação. */
export async function runSearch(
  db: Db,
  segment: string,
  area: Area,
  opts: { apiKey: string | undefined; limit: number; fetchImpl?: typeof fetch; maxPages?: number },
): Promise<SearchOutcome> {
  const broad = isBroad(area);
  if (!opts.apiKey) {
    const r = await upsertPlaces(db, demoPlaces(segment, area), { segment, isDemo: true });
    return { ...r, demo: true, broad };
  }
  const { places, calls } = await searchPlaces(segment, area, opts.apiKey, {
    fetchImpl: opts.fetchImpl,
    maxPages: opts.maxPages,
    canCall: () => tryConsume(db, 1, opts.limit),
  });
  if (calls === 0) return { error: "cota" };
  await db.delete(leads).where(eq(leads.isDemo, true));
  const r = await upsertPlaces(db, places, { segment });
  return { ...r, demo: false, broad };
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

export type ManyOutcome = { created: number; existing: number; demo: boolean; broad: boolean; segments: number; quotaReached: boolean };

/**
 * Busca vários ramos na mesma área. Com mais de um ramo, cada um usa só 1 página
 * (até 20 negócios), para não gastar a cota do mês de uma vez.
 */
export async function runSearchMany(
  db: Db,
  segmentsInput: string[],
  area: Area,
  opts: { apiKey: string | undefined; limit: number; fetchImpl?: typeof fetch },
): Promise<ManyOutcome> {
  const segments = resolveSegments(segmentsInput);
  const maxPages = segments.length > 1 ? 1 : undefined;
  const out: ManyOutcome = { created: 0, existing: 0, demo: !opts.apiKey, broad: isBroad(area), segments: 0, quotaReached: false };
  for (const segment of segments) {
    const r = await runSearch(db, segment, area, { ...opts, maxPages });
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
