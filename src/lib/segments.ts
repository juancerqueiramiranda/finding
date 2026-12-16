import { SEGMENTOS } from "./places-data";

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
