import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { leads } from "@/db/schema";
import { testDb } from "@/test/db";
import { applyEnrichment, upsertPlaces, type PlaceResult } from "./leads";

function place(id: string, over: Partial<PlaceResult> = {}): PlaceResult {
  return {
    placeId: id,
    name: `Negócio ${id}`,
    primaryType: "Oficina mecânica",
    neighborhood: "Itapuã",
    city: "Salvador",
    state: "BA",
    country: "Brasil",
    address: "Rua A, 1 - Itapuã, Salvador - BA",
    lat: -12.94,
    lng: -38.36,
    phone: "(71) 99876-5432",
    website: "https://exemplo.com.br",
    googleMapsUri: "https://maps.google.com/?cid=1",
    rating: 4.8,
    ratingCount: 132,
    ...over,
  };
}

describe("upsertPlaces", () => {
  it("não duplica e preserva status e anotações", async () => {
    const db = await testDb();
    expect(await upsertPlaces(db, [place("a"), place("b")], { segment: "oficina" })).toEqual({ created: 2, existing: 0 });
    await db.update(leads).set({ status: "contatado", notes: "ligar sexta" }).where(eq(leads.placeId, "a"));

    const r = await upsertPlaces(db, [place("a", { rating: 4.9 }), place("b"), place("c")], { segment: "outro" });
    expect(r).toEqual({ created: 1, existing: 2 });

    const [a] = await db.select().from(leads).where(eq(leads.placeId, "a"));
    expect(a.status).toBe("contatado");
    expect(a.notes).toBe("ligar sexta");
    expect(a.segment).toBe("oficina");
    expect(a.rating).toBeCloseTo(4.9);
    expect(await db.select().from(leads)).toHaveLength(3);
  });

  it("negócio sem site entra como sem_site e já com prioridade", async () => {
    const db = await testDb();
    await upsertPlaces(db, [place("x", { website: null })], { segment: "oficina" });
    const [x] = await db.select().from(leads);
    expect(x.siteStatus).toBe("sem_site");
    expect(x.score).toBe(80);
    expect(x.band).toBe("alta");
  });

  it("negócio com site entra como pendente", async () => {
    const db = await testDb();
    await upsertPlaces(db, [place("y")], { segment: "oficina", isDemo: true });
    const [y] = await db.select().from(leads);
    expect(y.siteStatus).toBe("pendente");
    expect(y.isDemo).toBe(true);
  });

  it("lista vazia não faz nada", async () => {
    const db = await testDb();
    expect(await upsertPlaces(db, [], { segment: "x" })).toEqual({ created: 0, existing: 0 });
  });
});

describe("applyEnrichment", () => {
  it("grava os contatos do site e recalcula a prioridade", async () => {
    const db = await testDb();
    await upsertPlaces(db, [place("z", { rating: null, ratingCount: null, phone: null })], { segment: "oficina" });
    const [z] = await db.select().from(leads);
    await applyEnrichment(db, z.id, {
      siteStatus: "nao_mobile",
      https: false,
      emails: ["a@b.com"],
      instagram: "https://www.instagram.com/z",
      facebook: null,
    });
    const [after] = await db.select().from(leads);
    expect(after.siteStatus).toBe("nao_mobile");
    expect(after.emails).toEqual(["a@b.com"]);
    expect(after.instagram).toBe("https://www.instagram.com/z");
    expect(after.score).toBe(35);
    expect(after.band).toBe("media");
  });
});
