import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE = "finding_session";
export const SESSION_DAYS = 30;

function key(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

export async function createSession(secret: string): Promise<string> {
  return new SignJWT({ sub: "juan" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(key(secret));
}

export async function verifySession(token: string | undefined, secret: string | undefined): Promise<boolean> {
  if (!token || !secret) return false;
  try {
    await jwtVerify(token, key(secret), { algorithms: ["HS256"] });
    return true;
  } catch {
    return false;
  }
}

/** Compara a senha sem vazar, pelo tempo de resposta, quantos caracteres batem. */
export function checkPassword(given: string, expected: string | undefined): boolean {
  if (!expected || !given) return false;
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(expected);
  let diff = a.length ^ b.length;
  for (let i = 0; i < b.length; i++) diff |= (a[i] ?? 0) ^ b[i];
  return diff === 0;
}
