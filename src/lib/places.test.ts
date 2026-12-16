import { describe, expect, it } from "vitest";
import { FIELD_MASK, searchPlaces } from "./places";

const area = { country: "Brasil", state: "BA", city: "Salvador", neighborhood: "Itapuã" };

function gPlace(id: string, extra: Record<string, unknown> = {}) {
  return {
    id,
    displayName: { text: `Oficina ${id}` },
    formattedAddress: `Rua ${id}, Itapuã, Salvador - BA`,
    addressComponents: [
      { longText: "Itapuã", shortText: "Itapuã", types: ["sublocality_level_1", "sublocality", "political"] },
      { longText: "Salvador", shortText: "Salvador", types: ["administrative_area_level_2", "political"] },
      { longText: "Bahia", shortText: "BA", types: ["administrative_area_level_1", "political"] },
      { longText: "Brasil", shortText: "BR", types: ["country", "political"] },
    ],
    location: { latitude: -12.94, longitude: -38.36 },
    nationalPhoneNumber: "(71) 99876-5432",
    websiteUri: "https://oficina.com.br/",
    rating: 4.7,
    userRatingCount: 88,
    googleMapsUri: "https://maps.google.com/?cid=1",
    primaryTypeDisplayName: { text: "Oficina mecânica" },
    businessStatus: "OPERATIONAL",
    ...extra,
  };
}

describe("searchPlaces", () => {
  it("segue as páginas, junta os resultados e ignora negócios fechados", async () => {
    const calls: { body: Record<string, unknown>; headers: Record<string, string> }[] = [];
    const pages = [
      { places: [gPlace("a"), gPlace("b", { businessStatus: "CLOSED_PERMANENTLY" })], nextPageToken: "t2" },
      { places: [gPlace("c")] },
    ];
    const fakeFetch = (async (_url: string, init: RequestInit) => {
      calls.push({ body: JSON.parse(String(init.body)), headers: init.headers as Record<string, string> });
      return new Response(JSON.stringify(pages[calls.length - 1]), { status: 200 });
    }) as unknown as typeof fetch;

    const r = await searchPlaces("oficina mecânica", area, "KEY", { fetchImpl: fakeFetch });

    expect(r.calls).toBe(2);
    expect(r.places.map((p) => p.placeId)).toEqual(["a", "c"]);
    expect(calls[0].body.textQuery).toBe("oficina mecânica em Itapuã, Salvador, BA, Brasil");
    expect(calls[0].body.languageCode).toBe("pt-BR");
    expect(calls[1].body.pageToken).toBe("t2");
    expect(calls[0].headers["X-Goog-Api-Key"]).toBe("KEY");
    expect(calls[0].headers["X-Goog-FieldMask"]).toBe(FIELD_MASK);
    expect(r.places[0]).toEqual({
      placeId: "a",
      name: "Oficina a",
      primaryType: "Oficina mecânica",
      neighborhood: "Itapuã",
      city: "Salvador",
      state: "BA",
      country: "Brasil",
      address: "Rua a, Itapuã, Salvador - BA",
      lat: -12.94,
      lng: -38.36,
      phone: "(71) 99876-5432",
      website: "https://oficina.com.br/",
      googleMapsUri: "https://maps.google.com/?cid=1",
      rating: 4.7,
      ratingCount: 88,
    });
  });

  it("para de paginar quando a cota não permite mais chamadas", async () => {
    let n = 0;
    const fakeFetch = (async () => {
      n++;
      return new Response(JSON.stringify({ places: [gPlace(`p${n}`)], nextPageToken: "x" }), { status: 200 });
    }) as unknown as typeof fetch;
    let allowed = 2;
    const r = await searchPlaces("x", area, "KEY", { fetchImpl: fakeFetch, canCall: async () => allowed-- > 0 });
    expect(r.calls).toBe(2);
    expect(n).toBe(2);
  });

  it("no máximo 3 páginas", async () => {
    let n = 0;
    const fakeFetch = (async () => {
      n++;
      return new Response(JSON.stringify({ places: [gPlace(`p${n}`)], nextPageToken: "x" }), { status: 200 });
    }) as unknown as typeof fetch;
    const r = await searchPlaces("x", area, "KEY", { fetchImpl: fakeFetch });
    expect(r.calls).toBe(3);
  });

  it("erro do Google vira exceção com a mensagem dele", async () => {
    const fakeFetch = (async () =>
      new Response(JSON.stringify({ error: { message: "API key not valid" } }), { status: 400 })) as unknown as typeof fetch;
    await expect(searchPlaces("x", area, "KEY", { fetchImpl: fakeFetch })).rejects.toThrow("API key not valid");
  });

  it("resposta sem places devolve lista vazia", async () => {
    const fakeFetch = (async () => new Response("{}", { status: 200 })) as unknown as typeof fetch;
    expect((await searchPlaces("x", area, "KEY", { fetchImpl: fakeFetch })).places).toEqual([]);
  });
});

describe("searchPlaces com limite de páginas", () => {
  it("maxPages 1 faz uma chamada só, mesmo havendo próxima página", async () => {
    let n = 0;
    const fakeFetch = (async () => {
      n++;
      return new Response(JSON.stringify({ places: [gPlace(`p${n}`)], nextPageToken: "x" }), { status: 200 });
    }) as unknown as typeof fetch;
    const r = await searchPlaces("x", area, "KEY", { fetchImpl: fakeFetch, maxPages: 1 });
    expect(r.calls).toBe(1);
    expect(n).toBe(1);
  });
});
