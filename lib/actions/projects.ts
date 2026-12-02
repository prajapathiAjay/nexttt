"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { isValidObjectId } from "mongoose";
import { connectDB } from "../db";
import { Activity, Comment, Project, Task, User } from "../models";
import { tags } from "../cache-tags";
import { logActivity } from "../activity";
import { requireUser } from "../dal/auth";
import { canManageProject, findAccessibleProject } from "../dal/projects";
import { parseFormData, projectSchema } from "../validation";
import type { FormState } from "../types";

// Every action re-checks the user and their permission. Server Actions are public HTTP
// endpoints: hiding a button in the UI doesn't stop someone from calling the action directly.

async function requireManager(projectId: string) {
  const user = await requireUser();
  const project = await findAccessibleProject(user, projectId);
  if (!project) throw new Error("Project not found");
  if (!canManageProject(user, project)) throw new Error("Only the project owner or an admin can do this");
  return { user, project };
}

function invalidateProject(projectId: string) {
  updateTag(tags.projects);
  updateTag(tags.project(projectId));
  updateTag(tags.dashboard);
}

export async function createProject(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = parseFormData(projectSchema, formData);
  if (!parsed.success) return parsed.state;

  await connectDB();
  if (await Project.exists({ key: parsed.data.key })) {
    return {
      status: "error",
      fieldErrors: { key: ["Another project already uses this key."] },
      values: Object.fromEntries(Object.entries(parsed.data)),
    };
  }

  const project = await Project.create({ ...parsed.data, owner: user.id, members: [user.id] });
  const projectId = String(project._id);
  await logActivity({
    projectId,
    actorId: user.id,
    message: `created the project ${project.name}`,
    href: `/projects/${projectId}`,
  });

  invalidateProject(projectId);
  redirect(`/projects/${projectId}`);
}

export async function updateProject(projectId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { user } = await requireManager(projectId);
  const parsed = parseFormData(projectSchema, formData);
  if (!parsed.success) return parsed.state;

  await connectDB();
  if (await Project.exists({ key: parsed.data.key, _id: { $ne: projectId } })) {
    return {
      status: "error",
      fieldErrors: { key: ["Another project already uses this key."] },
      values: Object.fromEntries(Object.entries(parsed.data)),
    };
  }

  await Project.updateOne({ _id: projectId }, parsed.data);
  await logActivity({
    projectId,
    actorId: user.id,
    message: "updated the project settings",
    href: `/projects/${projectId}/settings`,
  });

  invalidateProject(projectId);
  updateTag(tags.tasks(projectId)); // task codes include the project key
  return { status: "success", message: "Project saved." };
}

export async function deleteProject(projectId: string) {
  await requireManager(projectId);

  await connectDB();
  await Promise.all([
    Task.deleteMany({ project: projectId }),
    Comment.deleteMany({ project: projectId }),
    Activity.deleteMany({ project: projectId }),
  ]);
  await Project.deleteOne({ _id: projectId });

  invalidateProject(projectId);
  updateTag(tags.tasks(projectId));
  redirect("/projects");
}

export async function addMember(projectId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { user, project } = await requireManager(projectId);
  const memberId = String(formData.get("userId") ?? "");
  if (!isValidObjectId(memberId)) return { status: "error", message: "Pick someone to add." };
  if (project.members.some((m) => m.id === memberId)) return { status: "error", message: "They're already a member." };

  await connectDB();
  const member = await User.findById(memberId).select("name").lean();
  if (!member) return { status: "error", message: "That user no longer exists." };

  await Project.updateOne({ _id: projectId }, { $addToSet: { members: memberId } });
  await logActivity({ projectId, actorId: user.id, message: `added ${member.name} to ${project.name}` });

  invalidateProject(projectId);
  return { status: "success", message: `${member.name} added.` };
}

export async function removeMember(projectId: string, memberId: string) {
  const { project } = await requireManager(projectId);
  if (memberId === project.ownerId) throw new Error("The owner can't be removed");

  await connectDB();
  await Project.updateOne({ _id: projectId }, { $pull: { members: memberId } });
  // Their open tasks in this project become unassigned.
  await Task.updateMany({ project: projectId, assignee: memberId }, { assignee: null });

  invalidateProject(projectId);
  updateTag(tags.tasks(projectId));
}
