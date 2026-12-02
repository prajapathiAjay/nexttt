"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { isValidObjectId } from "mongoose";
import { connectDB } from "../db";
import { Comment, Task } from "../models";
import { tags } from "../cache-tags";
import { logActivity } from "../activity";
import { createTaskRecord } from "../services/tasks";
import { requireUser } from "../dal/auth";
import { canManageProject, findAccessibleProject } from "../dal/projects";
import { STATUS_VALUES, statusLabel, type TaskStatus } from "../constants";
import { commentSchema, parseFormData, taskSchema } from "../validation";
import type { Comment as CommentDTO, FormState, Project as ProjectDTO } from "../types";

async function requireMember(projectId: string) {
  const user = await requireUser();
  const project = await findAccessibleProject(user, projectId);
  if (!project) throw new Error("Project not found");
  return { user, project };
}

function invalidateTasks(projectId: string) {
  updateTag(tags.tasks(projectId));
  updateTag(tags.dashboard);
}

/** The assignee must be a member of the project. */
function checkAssignee(project: ProjectDTO, assigneeId: string | undefined): FormState | null {
  if (assigneeId && !project.members.some((m) => m.id === assigneeId)) {
    return { status: "error", fieldErrors: { assigneeId: ["Assignee must be a project member."] } };
  }
  return null;
}

export async function createTask(projectId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { user, project } = await requireMember(projectId);
  const parsed = parseFormData(taskSchema, formData);
  if (!parsed.success) return parsed.state;

  const result = await createTaskRecord(project, user, parsed.data);
  if (!result.ok) {
    return {
      status: "error",
      fieldErrors: { [result.field]: [result.error] },
      values: Object.fromEntries(formData) as Record<string, string>,
    };
  }

  invalidateTasks(projectId);
  redirect(result.href);
}

export async function updateTask(
  projectId: string,
  taskId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { user, project } = await requireMember(projectId);
  const parsed = parseFormData(taskSchema, formData);
  if (!parsed.success) return parsed.state;
  const { assigneeId, dueDate, ...fields } = parsed.data;
  const assigneeError = checkAssignee(project, assigneeId);
  if (assigneeError) return { ...assigneeError, values: Object.fromEntries(formData) as Record<string, string> };

  await connectDB();
  const task = await Task.findOne({ _id: taskId, project: projectId });
  if (!task) throw new Error("Task not found");

  const wasDone = task.status === "done";
  task.set({
    ...fields,
    assignee: assigneeId ?? null,
    dueDate: dueDate ? new Date(dueDate) : null,
    completedAt: fields.status === "done" ? (wasDone ? task.completedAt : new Date()) : null,
  });
  await task.save();

  const href = `/projects/${projectId}/tasks/${task.number}`;
  await logActivity({ projectId, actorId: user.id, message: `updated ${project.key}-${task.number}`, href });

  invalidateTasks(projectId);
  redirect(href);
}

/**
 * Called from the board with an optimistic update, so it returns a result instead of
 * redirecting. If it fails, the client rolls the card back and shows the message.
 */
export async function updateTaskStatus(
  projectId: string,
  taskId: string,
  status: TaskStatus,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!STATUS_VALUES.includes(status) || !isValidObjectId(taskId)) return { ok: false, error: "Invalid request" };
  const { user, project } = await requireMember(projectId);

  await connectDB();
  const task = await Task.findOne({ _id: taskId, project: projectId });
  if (!task) return { ok: false, error: "This task no longer exists." };
  if (task.status === status) return { ok: true };

  task.status = status;
  task.completedAt = status === "done" ? new Date() : null;
  await task.save();
  await logActivity({
    projectId,
    actorId: user.id,
    message: `moved ${project.key}-${task.number} to ${statusLabel(status)}`,
    href: `/projects/${projectId}/tasks/${task.number}`,
  });

  invalidateTasks(projectId);
  return { ok: true };
}

export async function deleteTask(projectId: string, taskId: string) {
  const { user, project } = await requireMember(projectId);

  await connectDB();
  const task = await Task.findOne({ _id: taskId, project: projectId });
  if (!task) throw new Error("Task not found");
  // Members can delete their own tasks; owners and admins can delete any.
  if (String(task.createdBy) !== user.id && !canManageProject(user, project)) {
    throw new Error("Only the task's creator, the project owner or an admin can delete it");
  }

  await Comment.deleteMany({ task: taskId });
  await task.deleteOne();
  await logActivity({ projectId, actorId: user.id, message: `deleted ${project.key}-${task.number}: ${task.title}` });

  invalidateTasks(projectId);
  redirect(`/projects/${projectId}`);
}

// ---------- Comments ----------

export async function addComment(
  projectId: string,
  taskId: string,
  body: string,
): Promise<{ ok: true; comment: CommentDTO } | { ok: false; error: string }> {
  const { user, project } = await requireMember(projectId);
  const parsed = commentSchema.safeParse({ body });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid comment" };

  await connectDB();
  const task = await Task.findOne({ _id: taskId, project: projectId }).select("number");
  if (!task) return { ok: false, error: "This task no longer exists." };

  const comment = await Comment.create({ task: taskId, project: projectId, author: user.id, body: parsed.data.body });
  await logActivity({
    projectId,
    actorId: user.id,
    message: `commented on ${project.key}-${task.number}`,
    href: `/projects/${projectId}/tasks/${task.number}`,
  });

  updateTag(tags.comments(taskId));
  return {
    ok: true,
    comment: {
      id: String(comment._id),
      body: comment.body,
      createdAt: comment.createdAt.toISOString(),
      author: { id: user.id, name: user.name },
    },
  };
}

export async function deleteComment(projectId: string, taskId: string, commentId: string) {
  const { user, project } = await requireMember(projectId);

  await connectDB();
  const comment = await Comment.findOne({ _id: commentId, task: taskId, project: projectId });
  if (!comment) return;
  if (String(comment.author) !== user.id && !canManageProject(user, project)) {
    throw new Error("You can only delete your own comments");
  }
  await comment.deleteOne();
  updateTag(tags.comments(taskId));
}
