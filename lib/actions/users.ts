"use server";

import bcrypt from "bcryptjs";
import { updateTag } from "next/cache";
import { isValidObjectId } from "mongoose";
import { connectDB } from "../db";
import { Project, User } from "../models";
import { tags } from "../cache-tags";
import { requireAdmin, requireUser } from "../dal/auth";
import { parseFormData, passwordChangeSchema, profileSchema, roleSchema } from "../validation";
import type { FormState } from "../types";

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = parseFormData(profileSchema, formData);
  if (!parsed.success) return parsed.state;

  await connectDB();
  await User.updateOne({ _id: user.id }, { name: parsed.data.name });

  // The name appears on projects and on tasks, so refresh those caches too.
  updateTag(tags.user(user.id));
  updateTag(tags.users);
  updateTag(tags.projects);
  const projects = await Project.find({ members: user.id }).select("_id").lean();
  for (const p of projects) updateTag(tags.tasks(String(p._id)));
  // Comment author names are refreshed when each comment cache expires (cacheLife "hours").
  return { status: "success", message: "Profile saved.", values: { name: parsed.data.name } };
}

export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = parseFormData(passwordChangeSchema, formData);
  if (!parsed.success) return parsed.state;

  await connectDB();
  const record = await User.findById(user.id).select("+passwordHash");
  if (!record || !(await bcrypt.compare(parsed.data.currentPassword, record.passwordHash))) {
    return { status: "error", fieldErrors: { currentPassword: ["That's not your current password."] } };
  }

  record.passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
  await record.save();
  return { status: "success", message: "Password changed." };
}

export async function setUserRole(userId: string, role: string) {
  const admin = await requireAdmin();
  const parsedRole = roleSchema.parse(role);
  if (!isValidObjectId(userId)) throw new Error("Invalid user");

  await connectDB();
  if (parsedRole === "member") {
    // Never leave the app without an admin.
    const otherAdmins = await User.countDocuments({ role: "admin", _id: { $ne: userId } });
    if (otherAdmins === 0) throw new Error("There must be at least one admin");
  }
  await User.updateOne({ _id: userId }, { role: parsedRole });

  updateTag(tags.user(userId)); // their session picks up the new role on the next request
  updateTag(tags.users);
  updateTag(tags.projects); // admins see every project
  if (userId === admin.id) updateTag(tags.dashboard);
}
