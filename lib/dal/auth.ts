import "server-only";
import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { forbidden, redirect } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { connectDB } from "../db";
import { User } from "../models";
import { getSession } from "../session";
import { tags } from "../cache-tags";
import type { Role } from "../constants";
import type { CurrentUser } from "../types";

/**
 * The signed-in user, or null.
 *
 * React's cache() de-duplicates within one request, so the layout, the page and
 * generateMetadata can all call this and the cookie is only verified once.
 * The DB lookup itself is cached across requests by user id (see getUserById).
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await getSession();
  if (!session || !isValidObjectId(session.userId)) return null;
  return getUserById(session.userId);
});

// Not exported: callers can't ask for another user's record by passing a different id.
async function getUserById(userId: string): Promise<CurrentUser | null> {
  "use cache";
  cacheTag(tags.user(userId));
  cacheLife("hours");

  await connectDB();
  const user = await User.findById(userId).lean();
  if (!user) return null;
  return { id: String(user._id), name: user.name, email: user.email, role: user.role as Role };
}

/**
 * Use at the top of every protected read and every Server Action.
 * proxy.ts already redirects signed-out visitors, but that's only an optimistic check:
 * the real authorization happens here, next to the data.
 */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (user) return user;

  // A valid cookie whose user no longer exists: send them to log in again.
  const session = await getSession();
  redirect(session ? "/login?expired=1" : "/login");
}

/** Admin-only pages and actions. Renders app/forbidden.tsx (HTTP 403) for everyone else. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "admin") forbidden();
  return user;
}
