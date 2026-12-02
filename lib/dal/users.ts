import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connectDB } from "../db";
import { Project, Task, User } from "../models";
import { tags } from "../cache-tags";
import { requireAdmin, requireUser } from "./auth";
import type { Role } from "../constants";
import type { UserSummary } from "../types";

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
  lastActiveAt: string | null;
};

async function loadAllUsers(): Promise<AdminUserRow[]> {
  "use cache";
  cacheTag(tags.users);
  cacheLife("hours");

  await connectDB();
  const users = await User.find().sort({ createdAt: 1 }).lean();
  return users.map((u) => ({
    id: String(u._id),
    name: u.name,
    email: u.email,
    role: u.role as Role,
    createdAt: (u.createdAt ?? new Date(0)).toISOString(),
    lastActiveAt: u.lastActiveAt ? u.lastActiveAt.toISOString() : null,
  }));
}

/** Admin page: full user list including emails. */
export async function getUsersForAdmin() {
  await requireAdmin();
  return loadAllUsers();
}

/**
 * For the "add member" picker. Members only ever get names and ids, never emails:
 * the data layer decides what leaves the server.
 */
export async function getUserDirectory(): Promise<UserSummary[]> {
  await requireUser();
  const users = await loadAllUsers();
  return users.map(({ id, name }) => ({ id, name }));
}

// ---------- Public numbers for the landing page ----------

/**
 * Same for every visitor, so it's cached and prerendered into the landing page's static HTML.
 * Refreshed hourly, or on demand when someone signs up (revalidateTag in the register action).
 */
export async function getPublicStats() {
  "use cache";
  cacheTag(tags.publicStats);
  cacheLife("hours");

  await connectDB();
  const [users, projects, tasksDone] = await Promise.all([
    User.estimatedDocumentCount(),
    Project.estimatedDocumentCount(),
    Task.countDocuments({ status: "done" }),
  ]);
  return { users, projects, tasksDone };
}
