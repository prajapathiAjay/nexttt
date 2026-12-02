import "server-only";
import { cookies } from "next/headers";
import { cacheLife } from "next/cache";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSessionToken, verifySessionToken } from "./session-token";

// The session lives in an httpOnly cookie: JavaScript in the page (including injected
// scripts) can't read it, unlike a token kept in localStorage.

export async function createSession(userId: string) {
  const token = await signSessionToken(userId);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax", // sent on normal navigation, blocked on cross-site POSTs
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function deleteSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/**
 * Reads and verifies the session cookie. Callers must sit behind <Suspense>.
 *
 * "use cache: private" is the Cache Components way to cache something that reads cookies:
 * - verifying the JWT checks its expiry against the current time, and Next.js only allows
 *   time-dependent work inside a cache scope or after connection();
 * - the result is never stored on the server. It's reused within one request, and the
 *   browser may keep the rendered output for `stale` seconds, which lets Next.js prefetch
 *   signed-in pages so navigation feels instant.
 * Every request that reaches the server still verifies the cookie again.
 */
export async function getSession() {
  "use cache: private";
  cacheLife({ stale: 60 });

  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}
