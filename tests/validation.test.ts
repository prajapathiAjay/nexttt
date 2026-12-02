import { describe, expect, it } from "vitest";
import { parseFormData, parseTaskFilters, registerSchema, safeRedirectPath, taskSchema } from "@/lib/validation";

function form(values: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(values)) fd.set(k, v);
  return fd;
}

describe("registerSchema", () => {
  it("normalises the email", () => {
    const result = registerSchema.parse({ name: "Ava", email: "  Ava@Example.COM ", password: "secret123" });
    expect(result.email).toBe("ava@example.com");
  });

  it("rejects weak passwords", () => {
    expect(registerSchema.safeParse({ name: "Ava", email: "a@b.co", password: "short" }).success).toBe(false);
    expect(registerSchema.safeParse({ name: "Ava", email: "a@b.co", password: "lettersonly" }).success).toBe(false);
  });
});

describe("taskSchema", () => {
  it("treats empty optional fields as not set", () => {
    const result = taskSchema.parse({ title: "Write tests", assigneeId: "", dueDate: "" });
    expect(result.assigneeId).toBeUndefined();
    expect(result.dueDate).toBeUndefined();
    expect(result.status).toBe("todo");
    expect(result.priority).toBe("medium");
  });

  it("rejects an invalid assignee id and date", () => {
    expect(taskSchema.safeParse({ title: "Write tests", assigneeId: "not-an-id" }).success).toBe(false);
    expect(taskSchema.safeParse({ title: "Write tests", dueDate: "2026-13-45" }).success).toBe(false);
  });
});

describe("parseFormData", () => {
  it("returns field errors and echoes values back, but never passwords", () => {
    const result = parseFormData(registerSchema, form({ name: "A", email: "nope", password: "x" }));
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.state.fieldErrors?.name).toBeDefined();
    expect(result.state.fieldErrors?.email).toBeDefined();
    expect(result.state.values).toEqual({ name: "A", email: "nope" });
  });
});

describe("parseTaskFilters", () => {
  it("falls back to defaults for junk in the URL", () => {
    const filters = parseTaskFilters({ status: "banana", page: "-3", sort: "sideways", assignee: "<script>" });
    expect(filters).toEqual({
      q: "",
      status: undefined,
      priority: undefined,
      assignee: undefined,
      sort: "newest",
      page: 1,
    });
  });

  it("keeps valid values and takes the first of repeated params", () => {
    const filters = parseTaskFilters({ status: ["review", "done"], page: "3", assignee: "me", q: " login " });
    expect(filters).toMatchObject({ status: "review", page: 3, assignee: "me", q: "login" });
  });
});

describe("safeRedirectPath", () => {
  it("allows same-site paths", () => {
    expect(safeRedirectPath("/projects/abc?x=1")).toBe("/projects/abc?x=1");
  });

  it("blocks open redirects to other sites", () => {
    expect(safeRedirectPath("https://evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("//evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("/\\evil.com")).toBe("/dashboard");
    expect(safeRedirectPath(null)).toBe("/dashboard");
  });
});
