import { geocodeQuery, isBroad, type Area } from "./area";
import type { PlaceResult } from "./leads";

/**
 * Busca de negócios reais no OpenStreetMap: gratuita e sem chave.
 * O Nominatim encontra o retângulo da área; o Overpass lista os negócios dentro dele.
 */

const NOMINATIM = "https://nominatim.openstreetmap.org/search";
/** Servidores públicos do Overpass, tentados em ordem até um responder. */
export const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];
const USER_AGENT = "Finding/1.0 (+https://github.com/juancerqueiramiranda/finding)";
export const OSM_LIMIT = 300;

type Rule = { tags: [string, string][]; name?: string };

/** Como cada ramo da lista aparece no OpenStreetMap. */
const RULES: Record<string, Rule> = {
  autoescola: { tags: [["amenity", "driving_school"]] },
  "oficina mecânica": { tags: [["shop", "car_repair"]] },
  restaurante: { tags: [["amenity", "restaurant"]] },
  "escritório de advocacia": { tags: [["office", "lawyer"]] },
  "clínica odontológica": { tags: [["amenity", "dentist"], ["healthcare", "dentist"]] },
  barbearia: { tags: [["shop", "hairdresser"]], name: "barb" },
  "salão de beleza": { tags: [["shop", "beauty"], ["shop", "hairdresser"]] },
  academia: { tags: [["leisure", "fitness_centre"]] },
  "pet shop": { tags: [["shop", "pet"]] },
  "clínica veterinária": { tags: [["amenity", "veterinary"]] },
  imobiliária: { tags: [["office", "estate_agent"]] },
  contabilidade: { tags: [["office", "accountant"]] },
  padaria: { tags: [["shop", "bakery"]] },
  "loja de roupas": { tags: [["shop", "clothes"]] },
  farmácia: { tags: [["amenity", "pharmacy"]] },
  "escola particular": { tags: [["amenity", "school"]] },
};

const ESTABLISHMENT_KEYS = ["shop", "amenity", "office", "craft"];

function overpassString(s: string): string {
  const regex = s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return regex.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function ruleFor(segment: string): Rule {
  return RULES[segment.toLowerCase()] ?? { tags: ESTABLISHMENT_KEYS.map((k) => [k, ""] as [string, string]), name: segment };
}

/** Filtros do Overpass para um ramo. Ramo fora da lista é buscado pelo nome, só em estabelecimentos. */
export function segmentFilters(segment: string): string[] {
  const rule = ruleFor(segment);
  const name = rule.name ? `["name"~"${overpassString(rule.name)}",i]` : "";
  return rule.tags.map(([k, v]) => (v ? `["${k}"="${v}"]` : `["${k}"]`) + name);
}

/** Uma consulta só para todos os ramos, dentro do retângulo [sul, oeste, norte, leste]. */
/** Em estado ou país inteiro, busca só pontos (bem mais leve) e dá mais tempo ao servidor. */
export function buildOverpassQuery(
  segments: string[],
  bbox: [number, number, number, number],
  limit = OSM_LIMIT,
  opts: { broad?: boolean } = {},
): string {
  const box = bbox.join(",");
  const kind = opts.broad ? "node" : "nwr";
  const timeout = opts.broad ? 90 : 30;
  const parts = segments.flatMap((s) => segmentFilters(s).map((f) => `  ${kind}${f}["name"](${box});`));
  return `[out:json][timeout:${timeout}];\n(\n${[...new Set(parts)].join("\n")}\n);\nout center tags ${limit};`;
}

type OsmElement = {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

function matches(tags: Record<string, string>, segment: string): boolean {
  const rule = ruleFor(segment);
  const tagOk = rule.tags.some(([k, v]) => (v ? tags[k] === v : k in tags));
  const nameOk = !rule.name || (tags.name ?? "").toLowerCase().includes(rule.name.toLowerCase());
  return tagOk && nameOk;
}

function classify(tags: Record<string, string>, segments: string[]): string | null {
  // Ramos com exigência de nome (ex.: barbearia) primeiro, para não caírem num ramo mais genérico.
  const ordered = [...segments].sort((a, b) => Number(Boolean(ruleFor(b).name)) - Number(Boolean(ruleFor(a).name)));
  return ordered.find((s) => matches(tags, s)) ?? null;
}

function first(v: string | undefined): string | null {
  const s = v?.split(";")[0]?.trim();
  return s ? s : null;
}

function normalizeWebsite(v: string | null): string | null {
  if (!v) return null;
  return /^https?:\/\//i.test(v) ? v : `https://${v}`;
}

function normalizeInstagram(v: string | null): string | null {
  if (!v) return null;
  const m = v.match(/instagram\.com\/([A-Za-z0-9_.]+)/i) ?? v.match(/^@?([A-Za-z0-9_.]+)$/);
  return m ? `https://www.instagram.com/${m[1].replace(/\.+$/, "")}` : null;
}

export type OsmPlace = PlaceResult & { segment: string; emails: string[]; instagram: string | null };

export function mapOsmElement(el: OsmElement, segments: string[], area: Area): OsmPlace | null {
  const tags = el.tags ?? {};
  const name = tags.name?.trim();
  const lat = el.lat ?? el.center?.lat ?? null;
  const lng = el.lon ?? el.center?.lon ?? null;
  if (!name || lat === null || lng === null) return null;
  const segment = classify(tags, segments);
  if (!segment) return null;

  const street = [tags["addr:street"], tags["addr:housenumber"]].filter(Boolean).join(", ");
  const neighborhood = tags["addr:suburb"] ?? tags["addr:neighbourhood"] ?? (area.neighborhood?.trim() || null);
  const city = tags["addr:city"] ?? (area.city?.trim() || null);
  const place = [neighborhood, city].filter(Boolean).join(", ");
  const address = [street, place].filter(Boolean).join(" - ") || null;
  const email = first(tags.email ?? tags["contact:email"]);

  return {
    placeId: `osm-${el.type}-${el.id}`,
    name,
    segment,
    primaryType: segment,
    neighborhood,
    city,
    state: area.state?.trim() || null,
    country: area.country,
    address,
    lat,
    lng,
    phone: first(tags.phone ?? tags["contact:phone"] ?? tags["contact:mobile"] ?? tags["contact:whatsapp"]),
    website: normalizeWebsite(first(tags.website ?? tags["contact:website"] ?? tags.url)),
    googleMapsUri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`,
    rating: null,
    ratingCount: null,
    emails: email ? [email.toLowerCase()] : [],
    instagram: normalizeInstagram(first(tags["contact:instagram"] ?? tags.instagram)),
  };
}

/** Endereço do Nominatim para achar o retângulo de uma área. */
export function geocodeUrl(area: Area): string {
  const q = new URLSearchParams({ q: geocodeQuery(area), format: "jsonv2", limit: "1" });
  return `${NOMINATIM}?${q.toString()}`;
}

/** Retângulo [sul, oeste, norte, leste] da área, a partir da resposta do Nominatim. */
export function bboxFromNominatim(found: unknown): [number, number, number, number] {
  const bb = Array.isArray(found) ? (found[0] as { boundingbox?: string[] } | undefined)?.boundingbox?.map(Number) : undefined;
  if (!bb || bb.length !== 4 || bb.some((n) => Number.isNaN(n))) {
    throw new Error("Não encontrei essa área no mapa. Confira o nome da cidade ou do bairro.");
  }
  const [south, north, west, east] = bb;
  return [south, west, north, east];
}

export const BUSY_MESSAGE = "Os servidores do OpenStreetMap estão ocupados agora. Tente de novo em alguns minutos.";
export const SLOW_MESSAGE =
  "O OpenStreetMap demorou demais para responder. Em cidades grandes, escolha um bairro ou menos ramos.";

/**
 * Tempo máximo, somando todos os servidores, que o Finding espera o Overpass.
 * A função na Vercel morre aos 60s; o resto do tempo fica para gravar os leads.
 */
export const OVERPASS_BUDGET_MS = 40_000;

/** Manda a consulta ao Overpass, tentando cada servidor até um responder. */
export async function fetchOverpass(
  query: string,
  opts: {
    fetchImpl?: typeof fetch;
    headers?: Record<string, string>;
    log?: (msg: string) => void;
    budgetMs?: number;
    now?: () => number;
  } = {},
): Promise<unknown[]> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const log = opts.log ?? (() => {});
  const now = opts.now ?? Date.now;
  const deadline = now() + (opts.budgetMs ?? OVERPASS_BUDGET_MS);
  let outOfTime = false;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    const left = deadline - now();
    if (left < 1_000) {
      outOfTime = true;
      break;
    }
    try {
      const res = await fetchImpl(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", ...opts.headers },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(left),
      });
      if (res.ok) {
        const data = (await res.json()) as { elements?: unknown[] };
        return Array.isArray(data.elements) ? data.elements : [];
      }
      log(`[overpass] ${new URL(endpoint).host} respondeu ${res.status}`);
    } catch (e) {
      const err = e as Error;
      if (err.name === "TimeoutError") outOfTime = true;
      log(`[overpass] ${new URL(endpoint).host} falhou: ${err.message}`);
    }
  }
  throw new Error(outOfTime ? SLOW_MESSAGE : BUSY_MESSAGE);
}

function isElement(v: unknown): v is OsmElement {
  if (!v || typeof v !== "object") return false;
  const e = v as Record<string, unknown>;
  return typeof e.type === "string" && typeof e.id === "number" && (e.tags === undefined || (typeof e.tags === "object" && e.tags !== null));
}

/** Converte a lista crua do Overpass em leads, descartando itens sem nome, malformados ou repetidos. */
export function parseOsmElements(elements: unknown[], segments: string[], area: Area): OsmPlace[] {
  const out: OsmPlace[] = [];
  const seen = new Set<string>();
  for (const el of elements) {
    if (!isElement(el)) continue;
    const p = mapOsmElement(el, segments, area);
    if (p && !seen.has(p.placeId)) {
      seen.add(p.placeId);
      out.push(p);
    }
  }
  return out;
}

/** Busca negócios reais de vários ramos de uma vez, numa área, pelo OpenStreetMap (feito pelo servidor). */
export async function searchOsm(
  segments: string[],
  area: Area,
  opts: { fetchImpl?: typeof fetch; limit?: number } = {},
): Promise<OsmPlace[]> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const geo = await fetchImpl(geocodeUrl(area), { headers: { "User-Agent": USER_AGENT, "Accept-Language": "pt-BR" } });
  const bbox = bboxFromNominatim(geo.ok ? await geo.json().catch(() => null) : null);
  const query = buildOverpassQuery(segments, bbox, opts.limit ?? OSM_LIMIT, { broad: isBroad(area) });
  const elements = await fetchOverpass(query, {
    fetchImpl,
    headers: { "User-Agent": USER_AGENT },
    log: (m) => console.error(m),
  });
  return parseOsmElements(elements, segments, area);
}
