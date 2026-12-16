import { describe, expect, it } from "vitest";
import { parseManySearchInput } from "./validate";

describe("parseManySearchInput", () => {
  it("aceita lista de ramos e área", () => {
    expect(parseManySearchInput({ segments: ["padaria", 3, "oficina"], area: { country: "Brasil", city: "Salvador" } })).toEqual({
      segments: ["padaria", "oficina"],
      area: { country: "Brasil", state: null, city: "Salvador", neighborhood: null },
    });
  });
  it("aceita o formato antigo com um ramo só", () => {
    expect(parseManySearchInput({ segment: "padaria", area: { country: "Brasil" } })?.segments).toEqual(["padaria"]);
  });
  it("sem ramo devolve lista vazia (todos os ramos)", () => {
    expect(parseManySearchInput({ area: { country: "Brasil" } })?.segments).toEqual([]);
  });
  it("sem país é inválido", () => {
    expect(parseManySearchInput({ segments: ["x"], area: {} })).toBeNull();
  });
});

describe("segmentos de busca automática", () => {
  it("lista vazia vira 'Todos os ramos' e volta como lista vazia", async () => {
    const { encodeSavedSegments, decodeSavedSegments } = await import("./validate");
    expect(encodeSavedSegments([])).toBe("Todos os ramos");
    expect(decodeSavedSegments("Todos os ramos")).toEqual([]);
    expect(encodeSavedSegments(["padaria", "barbearia"])).toBe("padaria|barbearia");
    expect(decodeSavedSegments("padaria|barbearia")).toEqual(["padaria", "barbearia"]);
    expect(decodeSavedSegments("oficina")).toEqual(["oficina"]);
  });
});
