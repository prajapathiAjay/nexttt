// Zod schemas shared by Server Actions, Route Handlers and tests.
// Never trust the browser: everything submitted is validated here on the server.
import { z } from "zod";
import { PRIORITY_VALUES, PROJECT_COLORS, ROLES, STATUS_VALUES } from "./constants";
import type { FormState } from "./types";

// Trim and lowercase first, then check the format (so " Ava@Example.com " is accepted).
const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"));
const password = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Use at most 72 characters") // bcrypt ignores bytes after 72
  .regex(/[a-zA-Z]/, "Include at least one letter")
  .regex(/[0-9]/, "Include at least one number");
const name = z.string().trim().min(2, "Use at least 2 characters").max(60, "Use at most 60 characters");

// An empty <input> submits "", which should mean "not set".
const optionalString = z
  .string()
  .trim()
  .transform((v) => (v === "" ? undefined : v))
  .optional();

export const objectIdSchema = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
});

export const registerSchema = z.object({ name, email, password });

export const projectSchema = z.object({
  name,
  key: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z][A-Z0-9]{1,4}$/, "2-5 letters or digits, starting with a letter (e.g. WEB)"),
  description: z.string().trim().max(500, "Use at most 500 characters").default(""),
  color: z.enum(PROJECT_COLORS).default("indigo"),
});

export const taskSchema = z.object({
  title: z.string().trim().min(3, "Use at least 3 characters").max(120, "Use at most 120 characters"),
  description: z.string().trim().max(5000, "Use at most 5000 characters").default(""),
  status: z.enum(STATUS_VALUES).default("todo"),
  priority: z.enum(PRIORITY_VALUES).default("medium"),
  assigneeId: optionalString.pipe(objectIdSchema.optional()),
  dueDate: optionalString.pipe(z.iso.date("Pick a valid date").optional()),
});

export const commentSchema = z.object({
  body: z.string().trim().min(1, "Write something first").max(2000, "Use at most 2000 characters"),
});

export const profileSchema = z.object({ name });

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: password,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

export const roleSchema = z.enum(ROLES);

/**
 * Filters for the task list, read from the URL (?q=&status=&page=).
 * `.catch()` means a hand-edited or stale URL falls back to defaults instead of crashing.
 */
export const taskFiltersSchema = z.object({
  q: z.string().trim().max(100).catch(""),
  status: z.enum(STATUS_VALUES).optional().catch(undefined),
  priority: z.enum(PRIORITY_VALUES).optional().catch(undefined),
  assignee: z
    .union([z.literal("me"), z.literal("none"), objectIdSchema])
    .optional()
    .catch(undefined),
  sort: z.enum(["newest", "oldest", "priority", "due"]).catch("newest"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});
export type TaskFilters = z.infer<typeof taskFiltersSchema>;

/** Turn Next.js searchParams (string | string[] | undefined) into validated filters. */
export function parseTaskFilters(searchParams: Record<string, string | string[] | undefined>): TaskFilters {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  return taskFiltersSchema.parse({
    q: first(searchParams.q) ?? "",
    status: first(searchParams.status) || undefined,
    priority: first(searchParams.priority) || undefined,
    assignee: first(searchParams.assignee) || undefined,
    sort: first(searchParams.sort) ?? "newest",
    page: first(searchParams.page) ?? 1,
  });
}

/**
 * Validate FormData against a schema. On failure, returns a FormState with field errors and the
 * submitted values (React 19 resets uncontrolled forms after an action, so the form needs them back).
 */
export function parseFormData<T extends z.ZodType>(
  schema: T,
  formData: FormData,
): { success: true; data: z.infer<T> } | { success: false; state: FormState } {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    // Skip React's internal $ACTION fields and never echo passwords back.
    if (typeof value === "string" && !key.startsWith("$") && !/password/i.test(key)) values[key] = value;
  }

  const result = schema.safeParse(Object.fromEntries(formData));
  if (result.success) return { success: true, data: result.data };

  return {
    success: false,
    state: {
      status: "error",
      message: "Please fix the highlighted fields.",
      fieldErrors: z.flattenError(result.error).fieldErrors as Record<string, string[]>,
      values,
    },
  };
}

/** Only allow same-site relative paths, so ?from=https://evil.com can't redirect off-site. */
export function safeRedirectPath(path: unknown, fallback = "/dashboard") {
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) {
    return fallback;
  }
  return path;
}
