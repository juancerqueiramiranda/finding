import { describe, expect, it } from "vitest";
import { leads, savedSearches } from "@/db/schema";
import { testDb } from "@/test/db";
import { ALL_SEGMENTS_LABEL, runDaily } from "./daily";
import { SEGMENTOS } from "./places-data";

describe("runDaily", () => {
  it("roda só as buscas ligadas, marca a data e analisa sites pendentes", async () => {
    const db = await testDb();
    await db.insert(savedSearches).values([
      { segment: "oficina", country: "Brasil", state: "BA", city: "Salvador" },
      { segment: "autoescola", country: "Brasil", state: "BA", city: "Salvador", active: false },
    ]);
    const checked: string[] = [];
    const r = await runDaily(db, {
      apiKey: undefined,
      limit: 800,
      check: async (url) => {
        checked.push(url);
        return { siteStatus: "ok", https: true, emails: [], instagram: null, facebook: null };
      },
    });
    expect(r.searches).toBe(1);
    const rows = await db.select().from(leads);
    expect(new Set(rows.map((l) => l.segment))).toEqual(new Set(["oficina"]));
    expect(checked).toEqual(["https://example.com", "https://example.org"]);
    expect(rows.filter((l) => l.siteStatus === "pendente")).toHaveLength(0);
    const ss = await db.select().from(savedSearches);
    expect(ss.find((s) => s.segment === "oficina")?.lastRunAt).not.toBeNull();
    expect(ss.find((s) => s.segment === "autoescola")?.lastRunAt).toBeNull();
  });

  it("um site que dá erro não impede os outros", async () => {
    const db = await testDb();
    await db.insert(savedSearches).values({ segment: "x", country: "Brasil", city: "Salvador", state: "BA" });
    let n = 0;
    const r = await runDaily(db, {
      apiKey: undefined,
      limit: 800,
      check: async () => {
        if (n++ === 0) throw new Error("boom");
        return { siteStatus: "ok", https: true, emails: [], instagram: null, facebook: null };
      },
    });
    expect(r.enriched).toBe(1);
  });

  it("para as buscas quando a cota acaba e registra o motivo", async () => {
    const db = await testDb();
    await db.insert(savedSearches).values({ segment: "x", country: "Brasil" });
    const r = await runDaily(db, { apiKey: "K", limit: 0, check: async () => { throw new Error(); } });
    expect(r.quotaReached).toBe(true);
  });
});

describe("runDaily com vários ramos", () => {
  it("busca automática de 'Todos os ramos' roda todos os ramos da lista", async () => {
    const db = await testDb();
    await db.insert(savedSearches).values({ segment: ALL_SEGMENTS_LABEL, country: "Brasil", state: "BA", city: "Salvador" });
    const r = await runDaily(db, { apiKey: undefined, limit: 800, check: async () => ({ siteStatus: "ok", https: true, emails: [], instagram: null, facebook: null }) });
    expect(r.searches).toBe(1);
    const segs = new Set((await db.select().from(leads)).map((l) => l.segment));
    expect(segs.size).toBe(SEGMENTOS.length);
  });
  it("busca automática com dois ramos separados por | roda os dois", async () => {
    const db = await testDb();
    await db.insert(savedSearches).values({ segment: "padaria|barbearia", country: "Brasil", city: "Salvador", state: "BA" });
    await runDaily(db, { apiKey: undefined, limit: 800, check: async () => ({ siteStatus: "ok", https: true, emails: [], instagram: null, facebook: null }) });
    const segs = new Set((await db.select().from(leads)).map((l) => l.segment));
    expect(segs).toEqual(new Set(["padaria", "barbearia"]));
  });
});
