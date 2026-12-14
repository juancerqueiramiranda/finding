import type { Area } from "./area";
import type { PlaceResult } from "./leads";

/**
 * Negócios fictícios para testar a interface antes de existir a chave do Google.
 * Todos começam com "[Exemplo]" e são gravados com isDemo = true.
 */
export function demoPlaces(segment: string, area: Area): PlaceResult[] {
  const city = area.city?.trim() || "Salvador";
  const hood = area.neighborhood?.trim() || "Centro";
  const variants: Partial<PlaceResult>[] = [
    { website: null, rating: 4.8, ratingCount: 132, phone: "(71) 90000-0001" },
    { website: "https://example.com", rating: 4.2, ratingCount: 40, phone: "(71) 3000-0002" },
    { website: null, rating: 3.9, ratingCount: 12, phone: null },
    { website: "https://example.org", rating: 4.6, ratingCount: 260, phone: "(71) 90000-0004" },
    { website: null, rating: null, ratingCount: null, phone: "(71) 90000-0005" },
  ];
  const slug = `${segment}-${area.country}-${area.state ?? ""}-${city}-${hood}`.toLowerCase().replace(/\s+/g, "-");
  return variants.map((v, i) => ({
    placeId: `demo-${slug}-${i + 1}`,
    name: `[Exemplo] ${segment} ${i + 1}`,
    primaryType: segment,
    neighborhood: hood,
    city,
    state: area.state?.trim() || "BA",
    country: area.country,
    address: `Endereço de exemplo ${i + 1} - ${hood}, ${city}`,
    lat: -12.97 + i * 0.012,
    lng: -38.48 + i * 0.015,
    googleMapsUri: null,
    phone: null,
    website: null,
    rating: null,
    ratingCount: null,
    ...v,
  }));
}
