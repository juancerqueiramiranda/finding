import { describe, expect, it } from "vitest";
import { leads } from "@/db/schema";
import { osmFetch, SAMPLE } from "@/test/osm-fake";
import { testDb } from "@/test/db";
import { SEGMENTOS } from "./places-data";
import { tryConsume } from "./quota";
import { resolveSegments, runSearchMany } from "./search";

const area = { country: "Brasil", state: "BA", city: "Salvador", neighborhood: "Barra" };

describe("resolveSegments", () => {
  it("sem ramo informado usa todos os ramos da lista", () => {
    expect(resolveSegments([])).toEqual(SEGMENTOS);
    expect(resolveSegments(["  ", ""])).toEqual(SEGMENTOS);
  });
  it("limpa, remove repetidos e limita a 20", () => {
    expect(resolveSegments([" padaria ", "Padaria", "oficina"])).toEqual(["padaria", "oficina"]);
    expect(resolveSegments(Array.from({ length: 30 }, (_, i) => `r${i}`))).toHaveLength(20);
  });
});

describe("runSearchMany sem chave do Google (OpenStreetMap)", () => {
  it("busca todos os ramos numa consulta só e grava negócios reais com o ramo certo", async () => {
    const db = await testDb();
    const counter = { nominatim: 0, overpass: 0 };
    const r = await runSearchMany(db, [], area, { apiKey: undefined, limit: 800, fetchImpl: osmFetch(SAMPLE, counter) });
    expect(counter).toEqual({ nominatim: 1, overpass: 1 });
    expect(r).toMatchObject({ created: 3, existing: 0, source: "osm", segments: SEGMENTOS.length, quotaReached: false });
    const rows = await db.select().from(leads);
    expect(Object.fromEntries(rows.map((l) => [l.name, l.segment]))).toEqual({
      "Padaria Real": "padaria",
      "Oficina Real": "oficina mecânica",
      "Barbearia do Léo": "barbearia",
    });
    expect(rows.every((l) => !l.isDemo)).toBe(true);
  });

  it("não gasta a cota do Google", async () => {
    const db = await testDb();
    await runSearchMany(db, ["padaria"], area, { apiKey: undefined, limit: 0, fetchImpl: osmFetch(SAMPLE) });
    expect((await db.select().from(leads)).map((l) => l.name)).toEqual(["Padaria Real"]);
  });

  it("apaga os dados de exemplo antigos", async () => {
    const db = await testDb();
    await db.insert(leads).values({ placeId: "demo-1", name: "[Exemplo] x", segment: "x", isDemo: true });
    await runSearchMany(db, ["padaria"], area, { apiKey: undefined, limit: 800, fetchImpl: osmFetch(SAMPLE) });
    expect((await db.select().from(leads)).some((l) => l.isDemo)).toBe(false);
  });
});

describe("runSearchMany com chave do Google", () => {
  it("com vários ramos usa só 1 página por ramo, para economizar a cota", async () => {
    const db = await testDb();
    let calls = 0;
    const f = (async () => {
      calls++;
      return new Response(
        JSON.stringify({ places: [{ id: `g${calls}`, displayName: { text: "N" }, businessStatus: "OPERATIONAL" }], nextPageToken: "t" }),
        { status: 200 },
      );
    }) as unknown as typeof fetch;
    const r = await runSearchMany(db, ["a", "b", "c"], area, { apiKey: "K", limit: 800, fetchImpl: f });
    expect(calls).toBe(3);
    expect(r).toMatchObject({ created: 3, segments: 3, quotaReached: false, source: "google" });
  });

  it("para quando a cota acaba e avisa", async () => {
    const db = await testDb();
    await tryConsume(db, 2, 3);
    let calls = 0;
    const f = (async () => {
      calls++;
      return new Response(JSON.stringify({ places: [{ id: `g${calls}`, displayName: { text: "N" } }] }), { status: 200 });
    }) as unknown as typeof fetch;
    const r = await runSearchMany(db, ["a", "b", "c"], area, { apiKey: "K", limit: 3, fetchImpl: f });
    expect(calls).toBe(1);
    expect(r).toMatchObject({ created: 1, segments: 1, quotaReached: true });
  });

  it("um ramo só continua com até 3 páginas", async () => {
    const db = await testDb();
    let calls = 0;
    const f = (async () => {
      calls++;
      return new Response(JSON.stringify({ places: [{ id: `g${calls}`, displayName: { text: "N" } }], nextPageToken: "t" }), { status: 200 });
    }) as unknown as typeof fetch;
    await runSearchMany(db, ["a"], area, { apiKey: "K", limit: 800, fetchImpl: f });
    expect(calls).toBe(3);
  });
});
