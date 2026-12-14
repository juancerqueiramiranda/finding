import { describe, expect, it } from "vitest";
import { computePriority } from "./priority";

describe("computePriority", () => {
  it("negócio sem site, bem avaliado e com celular é prioridade alta", () => {
    expect(
      computePriority({ siteStatus: "sem_site", https: null, rating: 4.8, ratingCount: 132, hasMobile: true }),
    ).toEqual({ score: 80, band: "alta" });
  });
  it("site ok e poucas avaliações é prioridade baixa", () => {
    expect(
      computePriority({ siteStatus: "ok", https: true, rating: 4.0, ratingCount: 10, hasMobile: false }),
    ).toEqual({ score: 0, band: "baixa" });
  });
  it("site sem versão mobile e sem https é prioridade média", () => {
    expect(
      computePriority({ siteStatus: "nao_mobile", https: false, rating: null, ratingCount: null, hasMobile: false }),
    ).toEqual({ score: 35, band: "media" });
  });
  it("200 ou mais avaliações somam 15, não 25", () => {
    expect(
      computePriority({ siteStatus: "ok", https: true, rating: null, ratingCount: 300, hasMobile: false }).score,
    ).toBe(15);
  });
  it("site ainda pendente de análise não soma pontos de site", () => {
    expect(
      computePriority({ siteStatus: "pendente", https: false, rating: null, ratingCount: null, hasMobile: false }).score,
    ).toBe(0);
  });
  it("site quebrado soma 35", () => {
    expect(
      computePriority({ siteStatus: "quebrado", https: null, rating: null, ratingCount: null, hasMobile: false }).score,
    ).toBe(35);
  });
});
