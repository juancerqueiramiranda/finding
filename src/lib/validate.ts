import type { Area } from "./area";

function str(v: unknown, max = 120): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/** Lê segmento e área de um corpo JSON qualquer. Devolve null se faltar o essencial. */
export function parseSearchInput(body: unknown): { segment: string; area: Area } | null {
  const b = (body ?? {}) as Record<string, unknown>;
  const a = (b.area ?? {}) as Record<string, unknown>;
  const segment = str(b.segment, 80);
  const country = str(a.country, 60);
  if (!segment || !country) return null;
  return {
    segment,
    area: { country, state: str(a.state, 60) || null, city: str(a.city, 80) || null, neighborhood: str(a.neighborhood, 80) || null },
  };
}

/** Lê uma busca de vários ramos. Aceita também o formato antigo, com um ramo só em "segment". */
export function parseManySearchInput(body: unknown): { segments: string[]; area: Area } | null {
  const b = (body ?? {}) as Record<string, unknown>;
  const base = parseSearchInput({ ...b, segment: "x" });
  if (!base) return null;
  const list = Array.isArray(b.segments) ? b.segments : typeof b.segment === "string" ? [b.segment] : [];
  const segments = list.filter((s): s is string => typeof s === "string").map((s) => s.trim().slice(0, 80)).filter(Boolean).slice(0, 20);
  return { segments, area: base.area };
}

export const ALL_SEGMENTS_LABEL = "Todos os ramos";

/** Como uma busca automática guarda seus ramos: "Todos os ramos" ou os ramos separados por "|". */
export function encodeSavedSegments(segments: string[]): string {
  return segments.length ? segments.join("|") : ALL_SEGMENTS_LABEL;
}

export function decodeSavedSegments(value: string): string[] {
  if (value === ALL_SEGMENTS_LABEL) return [];
  return value.split("|").map((s) => s.trim()).filter(Boolean);
}
