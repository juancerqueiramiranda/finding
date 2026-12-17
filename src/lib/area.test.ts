import { describe, expect, it } from "vitest";
import { areaLabel, areaLevel, areaQuery, isBroad } from "./area";

describe("área da busca", () => {
  it("monta a consulta do bairro até o país", () => {
    expect(areaQuery({ country: "Brasil", state: "BA", city: "Salvador", neighborhood: "Itapuã" })).toBe(
      "Itapuã, Salvador, BA, Brasil",
    );
  });
  it("só o país", () => {
    expect(areaQuery({ country: "Portugal" })).toBe("Portugal");
    expect(areaLevel({ country: "Portugal" })).toBe("pais");
  });
  it("ignora campos vazios ou só com espaços", () => {
    const a = { country: "Brasil", state: "BA", city: "  ", neighborhood: "" };
    expect(areaQuery(a)).toBe("BA, Brasil");
    expect(areaLevel(a)).toBe("estado");
  });
  it("bairro sem cidade conta como bairro", () => {
    expect(areaLevel({ country: "Brasil", state: "BA", city: "Salvador", neighborhood: "Barra" })).toBe("bairro");
  });
  it("país e estado são áreas amplas; cidade e bairro não", () => {
    expect(isBroad({ country: "Brasil" })).toBe(true);
    expect(isBroad({ country: "Brasil", state: "BA" })).toBe(true);
    expect(isBroad({ country: "Brasil", state: "BA", city: "Feira de Santana" })).toBe(false);
  });
  it("rótulo legível", () => {
    expect(areaLabel({ country: "Brasil", state: "BA", city: "Salvador" })).toBe("Salvador, BA, Brasil");
  });
});

describe("geocodeQuery", () => {
  it("troca a sigla do estado pelo nome, para o mapa achar a área", async () => {
    const { geocodeQuery } = await import("./area");
    expect(geocodeQuery({ country: "Brasil", state: "BA" })).toBe("Bahia, Brasil");
    expect(geocodeQuery({ country: "Brasil", state: "SP", city: "Campinas" })).toBe("Campinas, São Paulo, Brasil");
    expect(geocodeQuery({ country: "Brasil", state: "BA", city: "Salvador", neighborhood: "Barra" })).toBe("Barra, Salvador, Bahia, Brasil");
  });
  it("fora do Brasil, ou com o nome já escrito, mantém como está", async () => {
    const { geocodeQuery } = await import("./area");
    expect(geocodeQuery({ country: "Portugal", state: "Porto", city: "Porto" })).toBe("Porto, Porto, Portugal");
    expect(geocodeQuery({ country: "Brasil", state: "Bahia" })).toBe("Bahia, Brasil");
  });
});
