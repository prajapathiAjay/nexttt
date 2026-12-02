import { getCurrentUser } from "@/lib/dal/auth";
import { findAccessibleProject } from "@/lib/dal/projects";
import { getBoardTasks } from "@/lib/dal/tasks";
import { statusLabel, priorityLabel } from "@/lib/constants";

/** GET /api/projects/:id/export: download every task in the project as a CSV file. */
export async function GET(_request: Request, { params }: RouteContext<"/api/projects/[projectId]/export">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Not signed in", { status: 401 });
  const { projectId } = await params;
  const project = await findAccessibleProject(user, projectId);
  if (!project) return new Response("Project not found", { status: 404 });

  const tasks = await getBoardTasks(project);
  const header = ["Code", "Title", "Status", "Priority", "Assignee", "Due date", "Created"];
  const rows = tasks.map((t) => [
    t.code,
    t.title,
    statusLabel(t.status),
    priorityLabel(t.priority),
    t.assignee?.name ?? "",
    t.dueDate ?? "",
    t.createdAt.slice(0, 10),
  ]);
  const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${project.key.toLowerCase()}-tasks.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}

/** Quote a CSV cell, and stop spreadsheet apps treating it as a formula (CSV injection). */
function csvCell(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}
