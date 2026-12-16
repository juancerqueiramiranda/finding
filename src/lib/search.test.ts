import { describe, expect, it } from "vitest";
import { leads } from "@/db/schema";
import { testDb } from "@/test/db";
import { tryConsume } from "./quota";
import { runSearch } from "./search";

const area = { country: "Brasil", state: "BA", city: "Salvador", neighborhood: "Barra" };

const okFetch = (async () =>
  new Response(
    JSON.stringify({ places: [{ id: "g1", displayName: { text: "Real" }, businessStatus: "OPERATIONAL" }] }),
    { status: 200 },
  )) as unknown as typeof fetch;

describe("runSearch (Google)", () => {
  it("com cota esgotada recusa sem chamar o Google", async () => {
    const db = await testDb();
    await tryConsume(db, 3, 3);
    let called = false;
    const f = (async () => {
      called = true;
      return new Response("{}");
    }) as unknown as typeof fetch;
    expect(await runSearch(db, "oficina", area, { apiKey: "K", limit: 3, fetchImpl: f })).toEqual({ error: "cota" });
    expect(called).toBe(false);
  });

  it("apaga dados de exemplo antigos e grava os reais", async () => {
    const db = await testDb();
    await db.insert(leads).values({ placeId: "demo-1", name: "[Exemplo] x", segment: "x", isDemo: true });
    const r = await runSearch(db, "oficina", { country: "Brasil", state: "BA" }, { apiKey: "K", limit: 800, fetchImpl: okFetch });
    expect(r).toEqual({ created: 1, existing: 0, broad: true });
    expect((await db.select().from(leads)).map((l) => l.name)).toEqual(["Real"]);
  });
});
