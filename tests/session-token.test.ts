import { describe, expect, it } from "vitest";
import { SignJWT } from "jose";
import { signSessionToken, verifySessionToken } from "@/lib/session-token";

const SECRET = "test-secret-that-is-at-least-32-characters-long";

describe("session tokens", () => {
  it("round-trips a user id", async () => {
    const token = await signSessionToken("user-123", SECRET);
    await expect(verifySessionToken(token, SECRET)).resolves.toEqual({ userId: "user-123" });
  });

  it("rejects a token signed with a different secret", async () => {
    const token = await signSessionToken("user-123", SECRET);
    await expect(verifySessionToken(token, "another-secret-that-is-also-32-chars-long!")).resolves.toBeNull();
  });

  it("rejects tampered, expired and missing tokens", async () => {
    const token = await signSessionToken("user-123", SECRET);
    await expect(verifySessionToken(token.slice(0, -2) + "xx", SECRET)).resolves.toBeNull();
    await expect(verifySessionToken(undefined, SECRET)).resolves.toBeNull();
    await expect(verifySessionToken("not.a.jwt", SECRET)).resolves.toBeNull();

    const expired = await new SignJWT({ userId: "user-123" })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
      .sign(new TextEncoder().encode(SECRET));
    await expect(verifySessionToken(expired, SECRET)).resolves.toBeNull();
  });

  it("refuses to run with a short secret", async () => {
    await expect(signSessionToken("user-123", "too-short")).rejects.toThrow(/32 characters/);
  });
});
