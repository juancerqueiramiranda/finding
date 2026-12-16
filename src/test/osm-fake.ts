/** Fetch falso que imita o Nominatim e o Overpass, para testar sem internet. */
export function osmFetch(
  elements: { id: number; tags: Record<string, string> }[],
  counter?: { nominatim: number; overpass: number },
): typeof fetch {
  return (async (url: string) => {
    if (String(url).includes("nominatim")) {
      if (counter) counter.nominatim++;
      return new Response(JSON.stringify([{ boundingbox: ["-13.0", "-12.9", "-38.5", "-38.3"] }]), { status: 200 });
    }
    if (counter) counter.overpass++;
    return new Response(
      JSON.stringify({ elements: elements.map((e) => ({ type: "node", lat: -12.95, lon: -38.4, ...e })) }),
      { status: 200 },
    );
  }) as unknown as typeof fetch;
}

export const SAMPLE: { id: number; tags: Record<string, string> }[] = [
  { id: 1, tags: { name: "Padaria Real", shop: "bakery", website: "https://padaria.example" } },
  { id: 2, tags: { name: "Oficina Real", shop: "car_repair", phone: "(71) 99876-5432" } },
  { id: 3, tags: { name: "Barbearia do Léo", shop: "hairdresser", website: "https://barbearia.example" } },
];
