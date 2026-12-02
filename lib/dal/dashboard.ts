import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "../db";
import { Activity, Task } from "../models";
import { tags } from "../cache-tags";
import { requireUser } from "./auth";
import { getMyProjects } from "./projects";
import { toTask, type LeanTask } from "./tasks";
import type { ActivityItem, Task as TaskDTO } from "../types";

const DAY = 24 * 60 * 60 * 1000;

async function myProjectIds() {
  const projects = await getMyProjects();
  return projects.map((p) => p.id);
}

// ---------- Stat cards: cached for a few minutes ----------

async function loadStats(userId: string, projectIds: string[]) {
  "use cache";
  cacheTag(tags.dashboard, ...projectIds.map(tags.tasks));
  cacheLife("minutes");

  await connectDB();
  const me = new Types.ObjectId(userId);
  const inMyProjects = { project: { $in: projectIds.map((id) => new Types.ObjectId(id)) } };
  // Date.now() is fine inside "use cache": the value is fixed for the life of the entry.
  const now = new Date();

  const [assignedOpen, overdue, completedThisWeek, openInProjects] = await Promise.all([
    Task.countDocuments({ ...inMyProjects, assignee: me, status: { $ne: "done" } }),
    Task.countDocuments({ ...inMyProjects, assignee: me, status: { $ne: "done" }, dueDate: { $lt: now } }),
    Task.countDocuments({ ...inMyProjects, status: "done", completedAt: { $gte: new Date(now.getTime() - 7 * DAY) } }),
    Task.countDocuments({ ...inMyProjects, status: { $ne: "done" } }),
  ]);

  return { projects: projectIds.length, assignedOpen, overdue, completedThisWeek, openInProjects };
}

export async function getDashboardStats() {
  const user = await requireUser();
  return loadStats(user.id, await myProjectIds());
}

// ---------- "Assigned to me" list ----------

async function loadMyTasks(userId: string, projectIds: string[]): Promise<TaskDTO[]> {
  "use cache";
  cacheTag(tags.dashboard, ...projectIds.map(tags.tasks));
  cacheLife("minutes");

  await connectDB();
  const tasks = await Task.aggregate<Record<string, unknown>>([
    {
      $match: {
        assignee: new Types.ObjectId(userId),
        status: { $ne: "done" },
        project: { $in: projectIds.map((id) => new Types.ObjectId(id)) },
      },
    },
    // Tasks with a due date first (soonest first), then the rest.
    { $addFields: { hasDue: { $cond: [{ $ifNull: ["$dueDate", false] }, 0, 1] } } },
    { $sort: { hasDue: 1, dueDate: 1, updatedAt: -1 } },
    { $limit: 8 },
    {
      $lookup: {
        from: "projects",
        localField: "project",
        foreignField: "_id",
        as: "projectDoc",
        pipeline: [{ $project: { key: 1 } }],
      },
    },
  ]);
  const populated = (await Task.populate(tasks, [
    { path: "assignee", select: "name" },
    { path: "createdBy", select: "name" },
  ])) as unknown as (LeanTask & { projectDoc: { key: string }[] })[];

  return populated.map((t) => toTask(t, t.projectDoc[0]?.key ?? "?"));
}

export async function getMyTasks() {
  const user = await requireUser();
  return loadMyTasks(user.id, await myProjectIds());
}

// ---------- Activity feed: deliberately NOT cached ----------

/**
 * Always fresh. connection() tells Next.js this read happens at request time, so it's
 * excluded from prerendering and streams in behind its <Suspense> boundary.
 */
export async function getRecentActivity(limit = 10): Promise<{ items: ActivityItem[]; fetchedAt: number }> {
  await connection();
  const projectIds = await myProjectIds();

  await connectDB();
  const items = await Activity.find({ project: { $in: projectIds } })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate("actor", "name")
    .populate("project", "name")
    .lean<
      {
        _id: Types.ObjectId;
        message: string;
        href?: string | null;
        createdAt: Date;
        actor: { _id: Types.ObjectId; name: string } | null;
        project: { name: string } | null;
      }[]
    >();

  return {
    items: items.map((a) => ({
      id: String(a._id),
      message: a.message,
      href: a.href ?? null,
      actor: a.actor ? { id: String(a.actor._id), name: a.actor.name } : { id: "", name: "Deleted user" },
      projectName: a.project?.name ?? "Deleted project",
      createdAt: a.createdAt.toISOString(),
    })),
    // "5 minutes ago" is measured from here, so rendering stays pure (no Date.now() in components).
    fetchedAt: Date.now(),
  };
}
