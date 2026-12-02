// Shared by server and client code, so nothing secret belongs here.

export const ROLES = ["admin", "member"] as const;
export type Role = (typeof ROLES)[number];

export const STATUSES = [
  { value: "todo", label: "To do" },
  { value: "in_progress", label: "In progress" },
  { value: "review", label: "In review" },
  { value: "done", label: "Done" },
] as const;
export const STATUS_VALUES = ["todo", "in_progress", "review", "done"] as const;
export type TaskStatus = (typeof STATUS_VALUES)[number];

export const PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
] as const;
export const PRIORITY_VALUES = ["low", "medium", "high", "urgent"] as const;
export type TaskPriority = (typeof PRIORITY_VALUES)[number];

// Higher number = more important. Used for sorting.
export const PRIORITY_RANK: Record<TaskPriority, number> = { low: 0, medium: 1, high: 2, urgent: 3 };

export const PROJECT_COLORS = ["indigo", "emerald", "amber", "rose", "sky", "violet"] as const;
export type ProjectColor = (typeof PROJECT_COLORS)[number];

export const TASKS_PER_PAGE = 10;

export function statusLabel(status: TaskStatus) {
  return STATUSES.find((s) => s.value === status)?.label ?? status;
}

export function priorityLabel(priority: TaskPriority) {
  return PRIORITIES.find((p) => p.value === priority)?.label ?? priority;
}
