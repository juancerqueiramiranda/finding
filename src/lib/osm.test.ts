import { describe, expect, it } from "vitest";
import { BUSY_MESSAGE, buildOverpassQuery, fetchOverpass, mapOsmElement, OVERPASS_ENDPOINTS, parseOsmElements, searchOsm, segmentFilters, SLOW_MESSAGE } from "./osm";

const area = { country: "Brasil", state: "BA", city: "Salvador", neighborhood: "Itapuã" };

const NOMINATIM = [
  {
    lat: "-12.94",
    lon: "-38.36",
    boundingbox: ["-12.96", "-12.92", "-38.39", "-38.33"],
    display_name: "Itapuã, Salvador, Bahia, Brasil",
  },
];

const OVERPASS: { elements: { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags: Record<string, string> }[] } = {
  elements: [
    {
      type: "node",
      id: 111,
      lat: -12.95,
      lon: -38.36,
      tags: {
        name: "Oficina do Zé",
        shop: "car_repair",
        phone: "+55 71 99876-5432",
        "addr:street": "Rua das Flores",
        "addr:housenumber": "12",
        "addr:suburb": "Itapuã",
        "addr:city": "Salvador",
      },
    },
    {
      type: "way",
      id: 222,
      center: { lat: -12.94, lon: -38.35 },
      tags: {
        name: "Padaria Pão Quente",
        shop: "bakery",
        "contact:website": "https://paoquente.com.br",
        "contact:instagram": "https://instagram.com/paoquente",
        email: "contato@paoquente.com.br",
      },
    },
    { type: "node", id: 333, lat: -12.9, lon: -38.3, tags: { shop: "bakery" } },
  ],
};

function fakeFetch(calls: { url: string; init?: RequestInit }[]) {
  return (async (url: string, init?: RequestInit) => {
    calls.push({ url: String(url), init });
    if (String(url).includes("nominatim")) return new Response(JSON.stringify(NOMINATIM), { status: 200 });
    return new Response(JSON.stringify(OVERPASS), { status: 200 });
  }) as unknown as typeof fetch;
}

describe("segmentFilters", () => {
  it("ramos conhecidos viram tags do OpenStreetMap", () => {
    expect(segmentFilters("oficina mecânica")).toEqual(['["shop"="car_repair"]']);
    expect(segmentFilters("padaria")).toEqual(['["shop"="bakery"]']);
  });
  it("ramo desconhecido busca pelo nome, só em estabelecimentos", () => {
    const f = segmentFilters('sorveteria "top"');
    expect(f.every((x) => x.includes('["name"~"sorveteria \\"top\\"",i]'))).toBe(true);
  });
});

describe("buildOverpassQuery", () => {
  it("junta todos os ramos numa consulta só, dentro do retângulo da área", () => {
    const q = buildOverpassQuery(["padaria", "oficina mecânica"], [-12.96, -38.39, -12.92, -38.33], 300);
    expect(q).toContain('nwr["shop"="bakery"]["name"](-12.96,-38.39,-12.92,-38.33);');
    expect(q).toContain('nwr["shop"="car_repair"]["name"](-12.96,-38.39,-12.92,-38.33);');
    expect(q).toContain("out center tags 300;");
  });
});

describe("mapOsmElement", () => {
  it("transforma um ponto do OpenStreetMap em lead, com o ramo certo", () => {
    const p = mapOsmElement(OVERPASS.elements[0], ["padaria", "oficina mecânica"], area);
    expect(p).toMatchObject({
      placeId: "osm-node-111",
      name: "Oficina do Zé",
      segment: "oficina mecânica",
      phone: "+55 71 99876-5432",
      address: "Rua das Flores, 12 - Itapuã, Salvador",
      neighborhood: "Itapuã",
      city: "Salvador",
      lat: -12.95,
      lng: -38.36,
      website: null,
    });
    expect(p?.googleMapsUri).toBe("https://www.google.com/maps/search/?api=1&query=-12.95%2C-38.36");
  });
  it("usa o centro de áreas e pega site, Instagram e e-mail das tags", () => {
    const p = mapOsmElement(OVERPASS.elements[1], ["padaria"], area);
    expect(p).toMatchObject({
      segment: "padaria",
      lat: -12.94,
      website: "https://paoquente.com.br",
      instagram: "https://www.instagram.com/paoquente",
      emails: ["contato@paoquente.com.br"],
    });
  });
  it("ignora lugares sem nome", () => {
    expect(mapOsmElement(OVERPASS.elements[2], ["padaria"], area)).toBeNull();
  });
});

describe("searchOsm", () => {
  it("acha a área no Nominatim e busca os negócios no Overpass", async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const r = await searchOsm(["padaria", "oficina mecânica"], area, { fetchImpl: fakeFetch(calls) });
    expect(calls[0].url).toContain("nominatim.openstreetmap.org/search");
    expect(new URL(calls[0].url).searchParams.get("q")).toBe("Itapuã, Salvador, Bahia, Brasil");
    expect(calls[1].url).toContain("overpass");
    expect(r.map((p) => p.name)).toEqual(["Oficina do Zé", "Padaria Pão Quente"]);
  });
  it("área não encontrada vira erro claro", async () => {
    const f = (async () => new Response("[]", { status: 200 })) as unknown as typeof fetch;
    await expect(searchOsm(["padaria"], area, { fetchImpl: f })).rejects.toThrow("Não encontrei essa área");
  });
  it("falha do Overpass vira erro claro", async () => {
    const f = (async (url: string) =>
      String(url).includes("nominatim")
        ? new Response(JSON.stringify(NOMINATIM), { status: 200 })
        : new Response("busy", { status: 429 })) as unknown as typeof fetch;
    await expect(searchOsm(["padaria"], area, { fetchImpl: f })).rejects.toThrow("OpenStreetMap");
  });
});

describe("servidores do Overpass", () => {
  it("tenta os próximos servidores quando um está ocupado", async () => {
    const tried: string[] = [];
    const f = (async (url: string) => {
      if (String(url).includes("nominatim")) return new Response(JSON.stringify(NOMINATIM), { status: 200 });
      tried.push(new URL(String(url)).host);
      return tried.length < 3 ? new Response("busy", { status: 429 }) : new Response(JSON.stringify(OVERPASS), { status: 200 });
    }) as unknown as typeof fetch;
    const r = await searchOsm(["padaria"], area, { fetchImpl: f });
    expect(tried).toHaveLength(3);
    expect(new Set(tried).size).toBe(3);
    expect(r.map((p) => p.name)).toEqual(["Padaria Pão Quente"]);
  });
  it("tem pelo menos 4 servidores", () => {
    expect(OVERPASS_ENDPOINTS.length).toBeGreaterThanOrEqual(4);
  });
});

describe("parseOsmElements", () => {
  it("converte e descarta o que não serve, sem repetir", () => {
    const els = [...OVERPASS.elements, OVERPASS.elements[0]];
    expect(parseOsmElements(els, ["padaria", "oficina mecânica"], area).map((p) => p.placeId)).toEqual([
      "osm-node-111",
      "osm-way-222",
    ]);
  });
  it("ignora itens malformados", () => {
    expect(parseOsmElements([null, 3, { type: "node" }, { type: "node", id: 9, lat: 1, lon: 1, tags: "x" }] as unknown[], ["padaria"], area)).toEqual([]);
  });
});

describe("áreas grandes", () => {
  it("em estado ou país, busca só pontos e dá mais tempo ao servidor", () => {
    const q = buildOverpassQuery(["padaria"], [-18, -46, -8, -37], 300, { broad: true });
    expect(q).toContain("[timeout:90]");
    expect(q).toContain('node["shop"="bakery"]["name"](-18,-46,-8,-37);');
    expect(q).not.toContain("nwr");
  });
  it("usa o nome do estado ao procurar a área", async () => {
    const calls: { url: string }[] = [];
    await searchOsm(["padaria"], { country: "Brasil", state: "BA" }, { fetchImpl: fakeFetch(calls) });
    expect(new URL(calls[0].url).searchParams.get("q")).toBe("Bahia, Brasil");
  });
});

describe("fetchOverpass com limite de tempo", () => {
  it("para de tentar servidores quando o tempo acaba e avisa que demorou", async () => {
    let t = 0;
    let calls = 0;
    const slow = (async () => {
      calls++;
      t += 30_000;
      throw Object.assign(new Error("The operation was aborted due to timeout"), { name: "TimeoutError" });
    }) as unknown as typeof fetch;
    await expect(fetchOverpass("q", { fetchImpl: slow, budgetMs: 40_000, now: () => t })).rejects.toThrow(SLOW_MESSAGE);
    expect(calls).toBe(2);
  });

  it("servidor ocupado continua dando a mensagem de ocupado", async () => {
    const busy = (async () => new Response("", { status: 429 })) as unknown as typeof fetch;
    await expect(fetchOverpass("q", { fetchImpl: busy })).rejects.toThrow(BUSY_MESSAGE);
  });
});
