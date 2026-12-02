// Signing and verifying the session token. Only depends on `jose` (Web Crypto), so it runs
// anywhere: Server Components, Server Actions, Route Handlers, proxy.ts, and unit tests.
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "taskflow_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export type SessionPayload = { userId: string };

function getKey(secret = process.env.SESSION_SECRET) {
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set and at least 32 characters long");
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(userId: string, secret?: string) {
  return new SignJWT({ userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getKey(secret));
}

/** Returns the payload for a valid, unexpired token, otherwise null. Never throws on bad input. */
export async function verifySessionToken(token: string | undefined, secret?: string): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getKey(secret), { algorithms: ["HS256"] });
    return typeof payload.userId === "string" ? { userId: payload.userId } : null;
  } catch {
    return null;
  }
}
