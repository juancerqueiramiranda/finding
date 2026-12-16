import { areaQuery, type Area } from "./area";
import type { PlaceResult } from "./leads";

export const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.addressComponents",
  "places.location",
  "places.nationalPhoneNumber",
  "places.internationalPhoneNumber",
  "places.websiteUri",
  "places.rating",
  "places.userRatingCount",
  "places.googleMapsUri",
  "places.primaryTypeDisplayName",
  "places.businessStatus",
  "nextPageToken",
].join(",");

const ENDPOINT = "https://places.googleapis.com/v1/places:searchText";
const MAX_PAGES = 3;

type AddressComponent = { longText?: string; shortText?: string; types?: string[] };
type GooglePlace = {
  id: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  addressComponents?: AddressComponent[];
  location?: { latitude?: number; longitude?: number };
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  primaryTypeDisplayName?: { text?: string };
  businessStatus?: string;
};

function component(list: AddressComponent[], types: string[], short = false): string | null {
  for (const t of types) {
    const c = list.find((x) => x.types?.includes(t));
    if (c) return (short ? c.shortText : c.longText) ?? c.longText ?? null;
  }
  return null;
}

export function mapPlace(g: GooglePlace, area: Area): PlaceResult {
  const comps = g.addressComponents ?? [];
  return {
    placeId: g.id,
    name: g.displayName?.text ?? "Sem nome",
    primaryType: g.primaryTypeDisplayName?.text ?? null,
    neighborhood: component(comps, ["sublocality_level_1", "sublocality", "neighborhood"]) ?? (area.neighborhood?.trim() || null),
    city: component(comps, ["administrative_area_level_2", "locality"]) ?? (area.city?.trim() || null),
    state: component(comps, ["administrative_area_level_1"], true) ?? (area.state?.trim() || null),
    country: component(comps, ["country"]) ?? area.country,
    address: g.formattedAddress ?? null,
    lat: g.location?.latitude ?? null,
    lng: g.location?.longitude ?? null,
    // O formato internacional traz o código do país, o que permite ligar também para fora do Brasil.
    phone: g.internationalPhoneNumber ?? g.nationalPhoneNumber ?? null,
    website: g.websiteUri ?? null,
    googleMapsUri: g.googleMapsUri ?? null,
    rating: g.rating ?? null,
    ratingCount: g.userRatingCount ?? null,
  };
}

export type SearchOptions = {
  fetchImpl?: typeof fetch;
  /** Chamado antes de cada página; devolve false quando a cota não permite mais chamadas. */
  canCall?: () => Promise<boolean>;
  /** Máximo de páginas (de 20 resultados) a buscar. Padrão: 3. */
  maxPages?: number;
};

/** Busca negócios na Places API (New). Cada página é uma chamada cobrada na cota. */
export async function searchPlaces(
  segment: string,
  area: Area,
  apiKey: string,
  opts: SearchOptions = {},
): Promise<{ places: PlaceResult[]; calls: number }> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const canCall = opts.canCall ?? (async () => true);
  const textQuery = `${segment.trim()} em ${areaQuery(area)}`;
  const places: PlaceResult[] = [];
  let calls = 0;
  let pageToken: string | undefined;
  const maxPages = Math.min(Math.max(opts.maxPages ?? MAX_PAGES, 1), MAX_PAGES);

  do {
    if (!(await canCall())) break;
    const res = await fetchImpl(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": FIELD_MASK,
      },
      body: JSON.stringify({ textQuery, languageCode: "pt-BR", pageSize: 20, ...(pageToken ? { pageToken } : {}) }),
    });
    calls++;
    const data = (await res.json().catch(() => ({}))) as {
      places?: GooglePlace[];
      nextPageToken?: string;
      error?: { message?: string };
    };
    if (!res.ok) throw new Error(data.error?.message ?? `Google respondeu ${res.status}`);
    for (const g of data.places ?? []) {
      if (g.businessStatus === "CLOSED_PERMANENTLY") continue;
      places.push(mapPlace(g, area));
    }
    pageToken = data.nextPageToken;
  } while (pageToken && calls < maxPages);

  return { places, calls };
}
