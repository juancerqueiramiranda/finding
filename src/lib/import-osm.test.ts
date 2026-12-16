import { describe, expect, it } from "vitest";
import { leads } from "@/db/schema";
import { testDb } from "@/test/db";
import { importOsm, parseImportInput } from "./import-osm";

const area = { country: "Brasil", state: "BA", city: "Salvador" };
const el = { type: "node", id: 5, lat: -12.9, lon: -38.4, tags: { name: "Padaria Real", shop: "bakery" } };

describe("parseImportInput", () => {
  it("aceita ramos, área e elementos", () => {
    const r = parseImportInput({ segments: ["padaria"], area, elements: [el] });
    expect(r?.elements).toHaveLength(1);
    expect(r?.segments).toEqual(["padaria"]);
  });
  it("recusa sem elementos em lista ou com elementos demais", () => {
    expect(parseImportInput({ segments: [], area, elements: "x" })).toBeNull();
    expect(parseImportInput({ segments: [], area, elements: Array(2001).fill(el) })).toBeNull();
  });
});

describe("importOsm", () => {
  it("grava os negócios vindos do navegador e apaga exemplos antigos", async () => {
    const db = await testDb();
    await db.insert(leads).values({ placeId: "demo-1", name: "[Exemplo] x", segment: "x", isDemo: true });
    const r = await importOsm(db, { segments: [], area, elements: [el] });
    expect(r).toMatchObject({ created: 1, existing: 0, source: "osm" });
    const rows = await db.select().from(leads);
    expect(rows.map((l) => [l.name, l.segment])).toEqual([["Padaria Real", "padaria"]]);
  });
});
