// Mongoose models. No "server-only" import here so the seed script (plain Node) can use them too.
// `models.X ?? model(...)` stops "Cannot overwrite model" errors when Next.js hot-reloads.
import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";
import { PRIORITY_VALUES, PROJECT_COLORS, ROLES, STATUS_VALUES } from "../constants";

const { ObjectId } = Schema.Types;

// ---------- User ----------
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false -> never returned unless a query asks for it with .select("+passwordHash")
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: "member" },
    lastActiveAt: { type: Date },
  },
  { timestamps: true },
);

// ---------- Project ----------
const projectSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    // Short prefix for task ids, like "WEB" in WEB-12. Unique across the app.
    key: { type: String, required: true, unique: true, uppercase: true, trim: true },
    description: { type: String, default: "", maxlength: 500 },
    color: { type: String, enum: PROJECT_COLORS, default: "indigo" },
    owner: { type: ObjectId, ref: "User", required: true },
    members: [{ type: ObjectId, ref: "User" }],
    // Incremented atomically to hand out task numbers (WEB-1, WEB-2, ...)
    taskCounter: { type: Number, default: 0 },
  },
  { timestamps: true },
);
projectSchema.index({ members: 1 });

// ---------- Task ----------
const taskSchema = new Schema(
  {
    project: { type: ObjectId, ref: "Project", required: true },
    number: { type: Number, required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", maxlength: 5000 },
    status: { type: String, enum: STATUS_VALUES, default: "todo" },
    priority: { type: String, enum: PRIORITY_VALUES, default: "medium" },
    assignee: { type: ObjectId, ref: "User", default: null },
    createdBy: { type: ObjectId, ref: "User", required: true },
    dueDate: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
taskSchema.index({ project: 1, number: 1 }, { unique: true });
taskSchema.index({ project: 1, status: 1 });
taskSchema.index({ assignee: 1, status: 1 });

// ---------- Comment ----------
const commentSchema = new Schema(
  {
    task: { type: ObjectId, ref: "Task", required: true, index: true },
    project: { type: ObjectId, ref: "Project", required: true },
    author: { type: ObjectId, ref: "User", required: true },
    body: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: true },
);

// ---------- Activity (feed on the dashboard) ----------
const activitySchema = new Schema(
  {
    project: { type: ObjectId, ref: "Project", required: true },
    actor: { type: ObjectId, ref: "User", required: true },
    message: { type: String, required: true },
    // Optional link, e.g. /projects/<id>/tasks/12
    href: { type: String, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
activitySchema.index({ project: 1, createdAt: -1 });

export type UserDoc = InferSchemaType<typeof userSchema> & { _id: Types.ObjectId };
export type ProjectDoc = InferSchemaType<typeof projectSchema> & { _id: Types.ObjectId };
export type TaskDoc = InferSchemaType<typeof taskSchema> & { _id: Types.ObjectId };
export type CommentDoc = InferSchemaType<typeof commentSchema> & { _id: Types.ObjectId };
export type ActivityDoc = InferSchemaType<typeof activitySchema> & { _id: Types.ObjectId };

export const User = (models.User as Model<UserDoc>) ?? model<UserDoc>("User", userSchema);
export const Project = (models.Project as Model<ProjectDoc>) ?? model<ProjectDoc>("Project", projectSchema);
export const Task = (models.Task as Model<TaskDoc>) ?? model<TaskDoc>("Task", taskSchema);
export const Comment = (models.Comment as Model<CommentDoc>) ?? model<CommentDoc>("Comment", commentSchema);
export const Activity = (models.Activity as Model<ActivityDoc>) ?? model<ActivityDoc>("Activity", activitySchema);
