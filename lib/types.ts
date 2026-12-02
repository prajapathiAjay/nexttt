// Plain, serializable shapes (DTOs) that leave the data layer.
// Mongoose documents never reach components: they hold ObjectIds and Dates, can't be
// cached with "use cache" or passed to Client Components, and may carry private fields.
import type { ProjectColor, Role, TaskPriority, TaskStatus } from "./constants";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

export type UserSummary = {
  id: string;
  name: string;
};

export type Project = {
  id: string;
  name: string;
  key: string;
  description: string;
  color: ProjectColor;
  ownerId: string;
  members: UserSummary[];
  createdAt: string;
};

export type ProjectWithCounts = Project & {
  openTasks: number;
  doneTasks: number;
};

export type Task = {
  id: string;
  projectId: string;
  number: number;
  /** e.g. "WEB-12" */
  code: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: UserSummary | null;
  createdBy: UserSummary | null;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Comment = {
  id: string;
  author: UserSummary;
  body: string;
  createdAt: string;
};

export type ActivityItem = {
  id: string;
  message: string;
  href: string | null;
  actor: UserSummary;
  projectName: string;
  createdAt: string;
};

/** What every form Server Action returns to useActionState. */
export type FormState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  /** Submitted values, sent back so the form can refill its inputs after an error. */
  values?: Record<string, string>;
};

export const initialFormState: FormState = { status: "idle" };
