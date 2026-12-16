import { describe, expect, it } from "vitest";
import { leads } from "@/db/schema";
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

describe("runSearchMany", () => {
  it("busca cada ramo e soma os resultados (modo exemplo)", async () => {
    const db = await testDb();
    const r = await runSearchMany(db, ["padaria", "barbearia"], area, { apiKey: undefined, limit: 800 });
    expect(r).toMatchObject({ created: 10, existing: 0, demo: true, segments: 2, quotaReached: false });
    const segs = new Set((await db.select().from(leads)).map((l) => l.segment));
    expect(segs).toEqual(new Set(["padaria", "barbearia"]));
  });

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
    expect(r).toMatchObject({ created: 3, segments: 3, quotaReached: false });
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
