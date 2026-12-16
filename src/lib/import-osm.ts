import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { leads } from "@/db/schema";
import { isBroad, type Area } from "./area";
import { upsertPlaces } from "./leads";
import { parseOsmElements } from "./osm";
import type { ManyOutcome } from "./search";
import { resolveSegments } from "./segments";
import { parseManySearchInput } from "./validate";

export const MAX_IMPORT = 2000;

/** Valida o que o navegador mandou depois de buscar no OpenStreetMap. */
export function parseImportInput(body: unknown): { segments: string[]; area: Area; elements: unknown[] } | null {
  const base = parseManySearchInput(body);
  const elements = (body as { elements?: unknown } | null)?.elements;
  if (!base || !Array.isArray(elements) || elements.length > MAX_IMPORT) return null;
  return { ...base, elements };
}

/** Grava os negócios que o navegador buscou no OpenStreetMap. */
export async function importOsm(
  db: Db,
  input: { segments: string[]; area: Area; elements: unknown[] },
): Promise<ManyOutcome> {
  const segments = resolveSegments(input.segments);
  const places = parseOsmElements(input.elements, segments, input.area);
  await db.delete(leads).where(eq(leads.isDemo, true));
  const r = await upsertPlaces(db, places, { segment: segments[0] });
  return { ...r, source: "osm", broad: isBroad(input.area), segments: segments.length, quotaReached: false };
}
