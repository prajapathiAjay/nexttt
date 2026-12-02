import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import { isValidObjectId, Types } from "mongoose";
import { connectDB } from "../db";
import { Project as ProjectModel, Task } from "../models";
import { tags } from "../cache-tags";
import { requireUser } from "./auth";
import type { ProjectColor } from "../constants";
import type { CurrentUser, Project, ProjectWithCounts } from "../types";

type LeanProject = {
  _id: Types.ObjectId;
  name: string;
  key: string;
  description?: string | null;
  color?: string | null;
  owner: Types.ObjectId;
  members: { _id: Types.ObjectId; name: string }[];
  createdAt?: Date;
};

function toProject(p: LeanProject): Project {
  return {
    id: String(p._id),
    name: p.name,
    key: p.key,
    description: p.description ?? "",
    color: (p.color ?? "indigo") as ProjectColor,
    ownerId: String(p.owner),
    members: p.members.map((m) => ({ id: String(m._id), name: m.name })),
    createdAt: (p.createdAt ?? new Date(0)).toISOString(),
  };
}

// ----- Permission rules (pure functions, easy to unit test) -----

export function isProjectMember(user: CurrentUser, project: Project) {
  return user.role === "admin" || project.members.some((m) => m.id === user.id);
}

export function canManageProject(user: CurrentUser, project: Project) {
  return user.role === "admin" || project.ownerId === user.id;
}

// ----- Cached reads (not exported: they skip the permission check) -----

async function loadProject(projectId: string): Promise<Project | null> {
  "use cache";
  cacheTag(tags.projects, tags.project(projectId));
  cacheLife("hours");

  await connectDB();
  const project = await ProjectModel.findById(projectId).populate("members", "name").lean<LeanProject>();
  return project ? toProject(project) : null;
}

async function loadProjectsFor(userId: string, isAdmin: boolean): Promise<ProjectWithCounts[]> {
  "use cache";
  cacheTag(tags.projects);
  cacheLife("hours");

  await connectDB();
  const filter = isAdmin ? {} : { members: new Types.ObjectId(userId) };
  const projects = await ProjectModel.find(filter)
    .sort({ createdAt: -1 })
    .populate("members", "name")
    .lean<LeanProject[]>();

  // Task counts per project, in one query.
  const counts = await Task.aggregate<{ _id: Types.ObjectId; open: number; done: number }>([
    { $match: { project: { $in: projects.map((p) => p._id) } } },
    {
      $group: {
        _id: "$project",
        open: { $sum: { $cond: [{ $ne: ["$status", "done"] }, 1, 0] } },
        done: { $sum: { $cond: [{ $eq: ["$status", "done"] }, 1, 0] } },
      },
    },
  ]);

  // Tags can be added after the query: the list also goes stale when any listed project's tasks change.
  for (const p of projects) cacheTag(tags.tasks(String(p._id)));

  return projects.map((p) => {
    const c = counts.find((x) => String(x._id) === String(p._id));
    return { ...toProject(p), openTasks: c?.open ?? 0, doneTasks: c?.done ?? 0 };
  });
}

// ----- Public API of the data layer -----

/** Projects the signed-in user can see (admins see all). */
export async function getMyProjects() {
  const user = await requireUser();
  return loadProjectsFor(user.id, user.role === "admin");
}

/** For Route Handlers and Server Actions: returns null instead of rendering a 404. */
export async function findAccessibleProject(user: CurrentUser, projectId: string) {
  if (!isValidObjectId(projectId)) return null;
  const project = await loadProject(projectId);
  return project && isProjectMember(user, project) ? project : null;
}

/**
 * For pages. Non-members get a 404 rather than a 403, so the app doesn't reveal
 * which project ids exist.
 */
export async function getProjectOrNotFound(projectId: string) {
  const user = await requireUser();
  const project = await findAccessibleProject(user, projectId);
  if (!project) notFound();
  return { user, project, canManage: canManageProject(user, project) };
}
