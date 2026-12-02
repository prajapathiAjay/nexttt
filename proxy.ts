// proxy.ts (called middleware.ts before Next.js 16) runs before every matched request.
// It does a fast, OPTIMISTIC auth check: is there a valid session cookie at all?
// It never queries the database. Real authorization happens in the data layer (lib/dal).
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "./lib/session-token";

const PROTECTED_PREFIXES = ["/dashboard", "/projects", "/settings", "/admin"];
const AUTH_PAGES = ["/login", "/register"];

export async function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;
  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (isProtected && !session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("from", pathname + search); // come back here after logging in
    return NextResponse.redirect(loginUrl);
  }

  // Already signed in: skip the login/register pages. `?expired=1` means the cookie is valid
  // but its user is gone (the data layer sent them here), so let the page render.
  if (AUTH_PAGES.includes(pathname) && session && !searchParams.has("expired")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  // Only run where it matters, not on static files, images or API routes.
  matcher: ["/dashboard/:path*", "/projects/:path*", "/settings/:path*", "/admin/:path*", "/login", "/register"],
};
