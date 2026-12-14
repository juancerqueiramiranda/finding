import { describe, expect, it } from "vitest";
import { parseBrPhone, telUrl, whatsappUrl } from "./phone";

describe("parseBrPhone", () => {
  it("reconhece celular no formato nacional", () => {
    expect(parseBrPhone("(71) 99876-5432")).toEqual({ ddd: "71", number: "998765432", isMobile: true });
  });
  it("reconhece celular no formato internacional", () => {
    expect(parseBrPhone("+55 71 99876-5432")).toEqual({ ddd: "71", number: "998765432", isMobile: true });
  });
  it("reconhece fixo", () => {
    expect(parseBrPhone("(71) 3333-4444")).toEqual({ ddd: "71", number: "33334444", isMobile: false });
  });
  it("devolve null para vazio ou inválido", () => {
    expect(parseBrPhone("")).toBeNull();
    expect(parseBrPhone(null)).toBeNull();
    expect(parseBrPhone(undefined)).toBeNull();
    expect(parseBrPhone("123")).toBeNull();
  });
});

describe("whatsappUrl / telUrl", () => {
  it("monta o link do WhatsApp só para celular", () => {
    expect(whatsappUrl("(71) 99876-5432")).toBe("https://wa.me/5571998765432");
    expect(whatsappUrl("(71) 3333-4444")).toBeNull();
    expect(whatsappUrl(null)).toBeNull();
  });
  it("monta o link de ligação para qualquer número válido", () => {
    expect(telUrl("(71) 3333-4444")).toBe("tel:+557133334444");
    expect(telUrl("+55 71 99876-5432")).toBe("tel:+5571998765432");
    expect(telUrl("")).toBeNull();
  });
});

describe("telefones de fora do Brasil", () => {
  it("número internacional de outro país não é lido como brasileiro", () => {
    expect(parseBrPhone("+1 212-555-0198")).toBeNull();
    expect(parseBrPhone("+351 912 345 678")).toBeNull();
    expect(whatsappUrl("+1 212-555-0198")).toBeNull();
  });
  it("ligar funciona com o número internacional completo", () => {
    expect(telUrl("+1 212-555-0198")).toBe("tel:+12125550198");
    expect(telUrl("+351 912 345 678")).toBe("tel:+351912345678");
  });
});
