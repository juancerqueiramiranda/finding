const BASE = "https://servicodados.ibge.gov.br/api/v1/localidades";

export type Uf = { sigla: string; nome: string };

/** Estados do Brasil (IBGE), guardados em cache por um dia. */
export async function listUfs(): Promise<Uf[]> {
  const res = await fetch(`${BASE}/estados?orderBy=nome`, { next: { revalidate: 86400 } });
  if (!res.ok) throw new Error(`IBGE respondeu ${res.status}`);
  const data = (await res.json()) as { sigla: string; nome: string }[];
  return data.map((d) => ({ sigla: d.sigla, nome: d.nome }));
}

/** Cidades de um estado (IBGE), guardadas em cache por um dia. */
export async function listCities(uf: string): Promise<string[]> {
  if (!/^[A-Z]{2}$/.test(uf)) return [];
  const res = await fetch(`${BASE}/estados/${uf}/municipios?orderBy=nome`, { next: { revalidate: 86400 } });
  if (!res.ok) throw new Error(`IBGE respondeu ${res.status}`);
  const data = (await res.json()) as { nome: string }[];
  return data.map((d) => d.nome);
}
