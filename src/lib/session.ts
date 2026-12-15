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
