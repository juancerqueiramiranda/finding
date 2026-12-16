import { eq, inArray, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { leads } from "@/db/schema";
import type { SiteCheck } from "./enrich";
import { parseBrPhone } from "./phone";
import { computePriority, type SiteStatus } from "./priority";

export type PlaceResult = {
  placeId: string;
  name: string;
  primaryType: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  phone: string | null;
  website: string | null;
  googleMapsUri: string | null;
  rating: number | null;
  ratingCount: number | null;
  /** Ramo deste negócio, quando a fonte já sabe (OpenStreetMap). Senão vale o ramo da busca. */
  segment?: string;
  emails?: string[];
  instagram?: string | null;
};

function hasMobile(phone: string | null): boolean {
  return parseBrPhone(phone)?.isMobile ?? false;
}

/**
 * Grava os negócios encontrados. Os novos entram com prioridade calculada; os que já
 * existiam só têm os dados do Google atualizados (status, anotações e segmento ficam).
 */
export async function upsertPlaces(
  db: Db,
  places: PlaceResult[],
  opts: { segment: string; isDemo?: boolean },
): Promise<{ created: number; existing: number }> {
  const unique = [...new Map(places.map((p) => [p.placeId, p])).values()];
  if (unique.length === 0) return { created: 0, existing: 0 };

  const found = await db
    .select({ placeId: leads.placeId })
    .from(leads)
    .where(inArray(leads.placeId, unique.map((p) => p.placeId)));
  const known = new Set(found.map((f) => f.placeId));

  for (const p of unique) {
    const google = {
      name: p.name,
      primaryType: p.primaryType,
      neighborhood: p.neighborhood,
      city: p.city,
      state: p.state,
      country: p.country,
      address: p.address,
      lat: p.lat,
      lng: p.lng,
      phone: p.phone,
      website: p.website,
      googleMapsUri: p.googleMapsUri,
      rating: p.rating,
      ratingCount: p.ratingCount,
    };
    if (known.has(p.placeId)) {
      await db.update(leads).set({ ...google, updatedAt: sql`now()` }).where(eq(leads.placeId, p.placeId));
      continue;
    }
    const siteStatus: SiteStatus = p.website ? "pendente" : "sem_site";
    const { score, band } = computePriority({
      siteStatus,
      https: null,
      rating: p.rating,
      ratingCount: p.ratingCount,
      hasMobile: hasMobile(p.phone),
    });
    await db
      .insert(leads)
      .values({
        placeId: p.placeId,
        segment: p.segment ?? opts.segment,
        isDemo: opts.isDemo ?? false,
        siteStatus,
        score,
        band,
        emails: p.emails ?? [],
        instagram: p.instagram ?? null,
        ...google,
      })
      .onConflictDoNothing();
  }
  return { created: unique.length - known.size, existing: known.size };
}

/** Grava o resultado da visita ao site e recalcula a prioridade. */
export async function applyEnrichment(db: Db, id: number, r: SiteCheck): Promise<void> {
  const [lead] = await db.select().from(leads).where(eq(leads.id, id));
  if (!lead) return;
  const { score, band } = computePriority({
    siteStatus: r.siteStatus,
    https: r.https,
    rating: lead.rating,
    ratingCount: lead.ratingCount,
    hasMobile: hasMobile(lead.phone),
  });
  await db
    .update(leads)
    .set({
      siteStatus: r.siteStatus,
      https: r.https,
      emails: r.emails,
      instagram: r.instagram,
      facebook: r.facebook,
      score,
      band,
      updatedAt: sql`now()`,
    })
    .where(eq(leads.id, id));
}
