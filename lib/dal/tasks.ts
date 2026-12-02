import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { Types, type PipelineStage } from "mongoose";
import { connectDB } from "../db";
import { Comment, Task } from "../models";
import { tags } from "../cache-tags";
import { PRIORITY_VALUES, TASKS_PER_PAGE, type TaskPriority, type TaskStatus } from "../constants";
import type { TaskFilters } from "../validation";
import type { Comment as CommentDTO, Project, Task as TaskDTO } from "../types";

// Every function here takes a `Project` DTO. Callers can only get one from
// getProjectOrNotFound/findAccessibleProject, which already checked membership.

type LeanUserRef = { _id: Types.ObjectId; name: string } | null;
export type LeanTask = {
  _id: Types.ObjectId;
  project: Types.ObjectId;
  number: number;
  title: string;
  description?: string | null;
  status: string;
  priority: string;
  assignee: LeanUserRef;
  createdBy: LeanUserRef;
  dueDate?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
};

const POPULATE = [
  { path: "assignee", select: "name" },
  { path: "createdBy", select: "name" },
];

const userRef = (u: LeanUserRef) => (u ? { id: String(u._id), name: u.name } : null);

export function toTask(t: LeanTask, projectKey: string): TaskDTO {
  return {
    id: String(t._id),
    projectId: String(t.project),
    number: t.number,
    code: `${projectKey}-${t.number}`,
    title: t.title,
    description: t.description ?? "",
    status: t.status as TaskStatus,
    priority: t.priority as TaskPriority,
    assignee: userRef(t.assignee),
    createdBy: userRef(t.createdBy),
    dueDate: t.dueDate ? t.dueDate.toISOString().slice(0, 10) : null,
    createdAt: (t.createdAt ?? new Date(0)).toISOString(),
    updatedAt: (t.updatedAt ?? new Date(0)).toISOString(),
  };
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ---------- Board: every task in the project ----------

async function loadBoardTasks(projectId: string, projectKey: string): Promise<TaskDTO[]> {
  "use cache";
  cacheTag(tags.tasks(projectId));
  cacheLife("hours");

  await connectDB();
  const tasks = await Task.find({ project: projectId })
    .sort({ updatedAt: -1 })
    .limit(500)
    .populate(POPULATE)
    .lean<LeanTask[]>();
  return tasks.map((t) => toTask(t, projectKey));
}

export function getBoardTasks(project: Project) {
  return loadBoardTasks(project.id, project.key);
}

// ---------- List view: search, filter, sort, paginate ----------

type SearchArgs = Omit<TaskFilters, "assignee"> & { assigneeId?: string | "none" };

async function searchTasksCached(projectId: string, projectKey: string, args: SearchArgs) {
  "use cache";
  // Every combination of filters is its own cache entry (arguments are part of the key);
  // the shared tag clears them all at once when a task changes.
  cacheTag(tags.tasks(projectId));
  cacheLife("minutes");

  await connectDB();
  const match: Record<string, unknown> = { project: new Types.ObjectId(projectId) };
  if (args.status) match.status = args.status;
  if (args.priority) match.priority = args.priority;
  if (args.assigneeId === "none") match.assignee = null;
  else if (args.assigneeId) match.assignee = new Types.ObjectId(args.assigneeId);

  if (args.q) {
    // "WEB-12" or "12" jumps to a task number; anything else searches the title.
    const numberMatch = args.q.match(new RegExp(`^(?:${escapeRegex(projectKey)}-)?(\\d+)$`, "i"));
    match.$or = [
      { title: { $regex: escapeRegex(args.q), $options: "i" } },
      ...(numberMatch ? [{ number: Number(numberMatch[1]) }] : []),
    ];
  }

  const sortStage: Record<string, 1 | -1> =
    args.sort === "oldest"
      ? { createdAt: 1 }
      : args.sort === "priority"
        ? { priorityRank: -1, createdAt: -1 }
        : args.sort === "due"
          ? { hasDue: -1, dueDate: 1, createdAt: -1 }
          : { createdAt: -1 };

  const pipeline: PipelineStage[] = [
    { $match: match },
    {
      $addFields: {
        priorityRank: { $indexOfArray: [PRIORITY_VALUES, "$priority"] },
        hasDue: { $cond: [{ $ifNull: ["$dueDate", false] }, 1, 0] },
      },
    },
    { $sort: sortStage },
    {
      // One round trip for both the page of results and the total count.
      $facet: {
        items: [{ $skip: (args.page - 1) * TASKS_PER_PAGE }, { $limit: TASKS_PER_PAGE }],
        total: [{ $count: "count" }],
      },
    },
  ];

  const [result] = await Task.aggregate<{ items: LeanTask[]; total: { count: number }[] }>(pipeline);
  const items = await Task.populate(result.items, POPULATE);
  const total = result.total[0]?.count ?? 0;

  return {
    tasks: (items as unknown as LeanTask[]).map((t) => toTask(t, projectKey)),
    total,
    page: args.page,
    pageCount: Math.max(1, Math.ceil(total / TASKS_PER_PAGE)),
  };
}

export function searchTasks(project: Project, filters: TaskFilters, currentUserId: string) {
  const { assignee, ...rest } = filters;
  // Resolve "me" here so the cache key holds a real id, not the word "me" (which differs per user).
  const assigneeId = assignee === "me" ? currentUserId : assignee;
  return searchTasksCached(project.id, project.key, { ...rest, assigneeId });
}

// ---------- One task ----------

async function loadTaskByNumber(projectId: string, projectKey: string, number: number) {
  "use cache";
  cacheTag(tags.tasks(projectId));
  cacheLife("hours");

  await connectDB();
  const task = await Task.findOne({ project: projectId, number }).populate(POPULATE).lean<LeanTask>();
  return task ? toTask(task, projectKey) : null;
}

export function getTaskByNumber(project: Project, number: number) {
  if (!Number.isInteger(number) || number < 1) return Promise.resolve(null);
  return loadTaskByNumber(project.id, project.key, number);
}

// ---------- Comments ----------

async function loadComments(taskId: string): Promise<CommentDTO[]> {
  "use cache";
  cacheTag(tags.comments(taskId));
  cacheLife("hours");

  await connectDB();
  const comments = await Comment.find({ task: taskId })
    .sort({ createdAt: 1 })
    .populate("author", "name")
    .lean<{ _id: Types.ObjectId; body: string; createdAt: Date; author: { _id: Types.ObjectId; name: string } }[]>();

  return comments.map((c) => ({
    id: String(c._id),
    body: c.body,
    createdAt: c.createdAt.toISOString(),
    author: { id: String(c.author._id), name: c.author.name },
  }));
}

/** `task` must come from getTaskByNumber, which is already scoped to an accessible project. */
export function getComments(task: TaskDTO) {
  return loadComments(task.id);
}
