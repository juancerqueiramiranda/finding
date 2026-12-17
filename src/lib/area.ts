export type Area = { country: string; state?: string | null; city?: string | null; neighborhood?: string | null };
export type AreaLevel = "pais" | "estado" | "cidade" | "bairro";

function clean(v: string | null | undefined): string {
  return (v ?? "").trim();
}

function parts(a: Area): string[] {
  return [a.neighborhood, a.city, a.state, a.country].map(clean).filter(Boolean);
}

/** Texto da área usado na busca: do mais específico para o mais amplo. */
export function areaQuery(a: Area): string {
  return parts(a).join(", ");
}

export function areaLabel(a: Area): string {
  return areaQuery(a);
}

export function areaLevel(a: Area): AreaLevel {
  if (clean(a.neighborhood)) return "bairro";
  if (clean(a.city)) return "cidade";
  if (clean(a.state)) return "estado";
  return "pais";
}

/** Em área ampla o Google só devolve uma amostra (até 60 resultados). */
export function isBroad(a: Area): boolean {
  const level = areaLevel(a);
  return level === "pais" || level === "estado";
}

export const DEFAULT_AREA: Area = { country: "Brasil", state: "BA", city: "Salvador", neighborhood: "" };

export const UF_NAMES: Record<string, string> = {
  AC: "Acre", AL: "Alagoas", AP: "Amapá", AM: "Amazonas", BA: "Bahia", CE: "Ceará", DF: "Distrito Federal",
  ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão", MT: "Mato Grosso", MS: "Mato Grosso do Sul",
  MG: "Minas Gerais", PA: "Pará", PB: "Paraíba", PR: "Paraná", PE: "Pernambuco", PI: "Piauí",
  RJ: "Rio de Janeiro", RN: "Rio Grande do Norte", RS: "Rio Grande do Sul", RO: "Rondônia", RR: "Roraima",
  SC: "Santa Catarina", SP: "São Paulo", SE: "Sergipe", TO: "Tocantins",
};

/** Texto da área para o serviço de mapas: no Brasil, a sigla do estado vira o nome completo. */
export function geocodeQuery(a: Area): string {
  const uf = clean(a.state).toUpperCase();
  const state = a.country === "Brasil" && UF_NAMES[uf] ? UF_NAMES[uf] : a.state;
  return areaQuery({ ...a, state });
}
