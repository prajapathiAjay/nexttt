import { revalidateTag } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/dal/auth";
import { findAccessibleProject } from "@/lib/dal/projects";
import { searchTasks } from "@/lib/dal/tasks";
import { createTaskRecord } from "@/lib/services/tasks";
import { parseTaskFilters, taskSchema } from "@/lib/validation";
import { tags } from "@/lib/cache-tags";

/**
 * A small REST API next to the UI (Route Handlers), for scripts and integrations:
 *   GET  /api/projects/:id/tasks?status=todo&q=login&page=2
 *   POST /api/projects/:id/tasks   { "title": "...", "priority": "high" }
 * Auth uses the same session cookie as the app. APIs answer with JSON status codes
 * (401/404/400), never with redirects to the login page.
 */

async function authorize(params: Promise<{ projectId: string }>) {
  const user = await getCurrentUser();
  if (!user) return { error: Response.json({ error: "Not signed in" }, { status: 401 }) };
  const { projectId } = await params;
  const project = await findAccessibleProject(user, projectId);
  if (!project) return { error: Response.json({ error: "Project not found" }, { status: 404 }) };
  return { user, project };
}

export async function GET(request: Request, { params }: RouteContext<"/api/projects/[projectId]/tasks">) {
  const auth = await authorize(params);
  if ("error" in auth) return auth.error;

  const searchParams = Object.fromEntries(new URL(request.url).searchParams);
  const result = await searchTasks(auth.project, parseTaskFilters(searchParams), auth.user.id);
  return Response.json(result);
}

export async function POST(request: Request, { params }: RouteContext<"/api/projects/[projectId]/tasks">) {
  const auth = await authorize(params);
  if ("error" in auth) return auth.error;

  // Same-origin check: a cookie-authenticated POST from another site must be rejected (CSRF).
  // Server Actions do this automatically; Route Handlers have to do it themselves.
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return Response.json({ error: "Cross-origin request blocked" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = taskSchema.safeParse(body ?? {});
  if (!parsed.success) {
    return Response.json({ error: "Invalid task", fields: z.flattenError(parsed.error).fieldErrors }, { status: 400 });
  }

  const result = await createTaskRecord(auth.project, auth.user, parsed.data);
  if (!result.ok)
    return Response.json({ error: result.error, fields: { [result.field]: [result.error] } }, { status: 400 });

  // updateTag() only works in Server Actions. In a Route Handler, revalidateTag() with
  // { expire: 0 } makes the next read fetch fresh data.
  revalidateTag(tags.tasks(auth.project.id), { expire: 0 });
  revalidateTag(tags.dashboard, { expire: 0 });

  return Response.json({ id: result.id, number: result.number, code: result.code, url: result.href }, { status: 201 });
}
