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
