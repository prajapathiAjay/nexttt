import "server-only";
import { connectDB } from "../db";
import { Project as ProjectModel, Task } from "../models";
import { logActivity } from "../activity";
import type { z } from "zod";
import type { taskSchema } from "../validation";
import type { CurrentUser, Project } from "../types";

/**
 * Creating a task, shared by the Server Action (forms) and the REST API (Route Handler),
 * so both follow exactly the same rules. Callers have already checked that `user` is a
 * member of `project` and validated `data`.
 */
export async function createTaskRecord(project: Project, user: CurrentUser, data: z.infer<typeof taskSchema>) {
  const { assigneeId, dueDate, ...fields } = data;
  if (assigneeId && !project.members.some((m) => m.id === assigneeId)) {
    return { ok: false as const, field: "assigneeId", error: "Assignee must be a project member." };
  }

  await connectDB();
  // $inc is atomic, so two tasks created at the same moment still get different numbers.
  const counter = await ProjectModel.findByIdAndUpdate(
    project.id,
    { $inc: { taskCounter: 1 } },
    { returnDocument: "after" },
  ).select("taskCounter");
  if (!counter) throw new Error("Project not found");
  const number = counter.taskCounter;

  const task = await Task.create({
    ...fields,
    project: project.id,
    number,
    assignee: assigneeId ?? null,
    dueDate: dueDate ? new Date(dueDate) : null,
    completedAt: fields.status === "done" ? new Date() : null,
    createdBy: user.id,
  });

  const href = `/projects/${project.id}/tasks/${number}`;
  await logActivity({
    projectId: project.id,
    actorId: user.id,
    message: `created ${project.key}-${number}: ${fields.title}`,
    href,
  });
  return { ok: true as const, id: String(task._id), number, code: `${project.key}-${number}`, href };
}
