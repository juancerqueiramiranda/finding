import { describe, expect, it } from "vitest";
import { leads, savedSearches } from "@/db/schema";
import { testDb } from "@/test/db";
import { osmFetch, SAMPLE } from "@/test/osm-fake";
import { ALL_SEGMENTS_LABEL, runDaily, runSaved } from "./daily";

const ok = async () => ({ siteStatus: "ok" as const, https: true, emails: [], instagram: null, facebook: null });

describe("runDaily", () => {
  it("roda só as buscas ligadas, marca a data e analisa sites pendentes", async () => {
    const db = await testDb();
    await db.insert(savedSearches).values([
      { segment: "padaria|barbearia", country: "Brasil", state: "BA", city: "Salvador" },
      { segment: "autoescola", country: "Brasil", state: "BA", city: "Salvador", active: false },
    ]);
    const checked: string[] = [];
    const r = await runDaily(db, {
      apiKey: undefined,
      limit: 800,
      fetchImpl: osmFetch(SAMPLE),
      check: async (url) => {
        checked.push(url);
        return ok();
      },
    });
    expect(r.searches).toBe(1);
    const rows = await db.select().from(leads);
    expect(new Set(rows.map((l) => l.segment))).toEqual(new Set(["padaria", "barbearia"]));
    expect(checked.sort()).toEqual(["https://barbearia.example", "https://padaria.example"]);
    expect(rows.filter((l) => l.siteStatus === "pendente")).toHaveLength(0);
    const ss = await db.select().from(savedSearches);
    expect(ss.find((s) => s.segment === "padaria|barbearia")?.lastRunAt).not.toBeNull();
    expect(ss.find((s) => s.segment === "autoescola")?.lastRunAt).toBeNull();
  });

  it("'Todos os ramos' traz todos os ramos da amostra", async () => {
    const db = await testDb();
    await db.insert(savedSearches).values({ segment: ALL_SEGMENTS_LABEL, country: "Brasil", state: "BA", city: "Salvador" });
    await runDaily(db, { apiKey: undefined, limit: 800, fetchImpl: osmFetch(SAMPLE), check: ok });
    expect((await db.select().from(leads)).length).toBe(3);
  });

  it("um site que dá erro não impede os outros", async () => {
    const db = await testDb();
    await db.insert(savedSearches).values({ segment: ALL_SEGMENTS_LABEL, country: "Brasil", city: "Salvador", state: "BA" });
    let n = 0;
    const r = await runDaily(db, {
      apiKey: undefined,
      limit: 800,
      fetchImpl: osmFetch(SAMPLE),
      check: async () => {
        if (n++ === 0) throw new Error("boom");
        return ok();
      },
    });
    expect(r.enriched).toBe(1);
  });

  it("uma busca que falha não derruba a rotina", async () => {
    const db = await testDb();
    await db.insert(savedSearches).values({ segment: "padaria", country: "Brasil" });
    const f = (async () => new Response("[]", { status: 200 })) as unknown as typeof fetch;
    const r = await runDaily(db, { apiKey: undefined, limit: 800, fetchImpl: f, check: ok });
    expect(r.errors).toHaveLength(1);
  });

  it("para as buscas quando a cota do Google acaba e registra o motivo", async () => {
    const db = await testDb();
    await db.insert(savedSearches).values({ segment: "x", country: "Brasil" });
    const r = await runDaily(db, { apiKey: "K", limit: 0, check: ok });
    expect(r.quotaReached).toBe(true);
  });
});

describe("runSaved", () => {
  it("roda uma busca na hora, mesmo pausada, e marca a data", async () => {
    const db = await testDb();
    const [s] = await db
      .insert(savedSearches)
      .values({ segment: ALL_SEGMENTS_LABEL, country: "Brasil", state: "BA", city: "Salvador", active: false })
      .returning();
    const r = await runSaved(db, s, { apiKey: undefined, limit: 800, fetchImpl: osmFetch(SAMPLE) });
    expect(r.created).toBe(3);
    const again = await runSaved(db, s, { apiKey: undefined, limit: 800, fetchImpl: osmFetch(SAMPLE) });
    expect(again.created).toBe(0);
    expect(again.existing).toBe(3);
    const [row] = await db.select().from(savedSearches);
    expect(row.lastRunAt).not.toBeNull();
    expect(row.active).toBe(false);
  });
});
