import { describe, expect, it } from "vitest";
import { checkPassword, createSession, verifySession } from "./session";

const SECRET = "um-segredo-bem-comprido-para-testes-123";

describe("sessão", () => {
  it("token criado é válido com o mesmo segredo", async () => {
    expect(await verifySession(await createSession(SECRET), SECRET)).toBe(true);
  });
  it("token com outro segredo é inválido", async () => {
    expect(await verifySession(await createSession(SECRET), "outro-segredo-bem-comprido-xyz-987")).toBe(false);
  });
  it("lixo ou vazio é inválido", async () => {
    expect(await verifySession("abc", SECRET)).toBe(false);
    expect(await verifySession(undefined, SECRET)).toBe(false);
  });
  it("sem segredo configurado nada é válido", async () => {
    expect(await verifySession(await createSession(SECRET), "")).toBe(false);
  });
});

describe("checkPassword", () => {
  it("compara a senha", () => {
    expect(checkPassword("abc123", "abc123")).toBe(true);
    expect(checkPassword("abc12", "abc123")).toBe(false);
    expect(checkPassword("", "")).toBe(false);
    expect(checkPassword("x", undefined)).toBe(false);
  });
});
