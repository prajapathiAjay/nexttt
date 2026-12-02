import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getProjectOrNotFound } from "@/lib/dal/projects";
import { searchTasks } from "@/lib/dal/tasks";
import { parseTaskFilters } from "@/lib/validation";
import { TaskFilters } from "@/components/tasks/task-filters";
import { Pagination } from "@/components/tasks/pagination";
import { Avatar, PriorityBadge, StatusBadge } from "@/components/ui/badges";
import { Card, EmptyState, Skeleton, SkeletonList } from "@/components/ui/misc";
import { cn, formatDate, isOverdue } from "@/lib/utils";
import { getToday } from "@/lib/today";

export const metadata: Metadata = { title: "Task list" };

export default function TaskListPage({ params, searchParams }: PageProps<"/projects/[projectId]/list">) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <TaskList params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function TaskList({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ projectId }, rawSearchParams] = await Promise.all([params, searchParams]);
  const { project, user } = await getProjectOrNotFound(projectId);
  // Untrusted URL input -> validated filters (bad values fall back to defaults).
  const filters = parseTaskFilters(rawSearchParams);
  const { tasks, total, page, pageCount } = await searchTasks(project, filters, user.id);
  const today = await getToday();

  return (
    <>
      <TaskFilters members={project.members} />
      {tasks.length === 0 ? (
        <EmptyState title="No tasks match" description="Try a different search or clear the filters." />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500 uppercase">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Task
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Priority
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Assignee
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Due
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {tasks.map((task) => (
                <tr key={task.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3">
                    <Link
                      href={`/projects/${project.id}/tasks/${task.number}`}
                      className="hover:text-brand-700 flex items-baseline gap-2 font-medium text-zinc-900"
                    >
                      <span className="font-mono text-xs font-normal text-zinc-400">{task.code}</span>
                      {task.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={task.status} />
                  </td>
                  <td className="px-4 py-3">
                    <PriorityBadge priority={task.priority} />
                  </td>
                  <td className="px-4 py-3">
                    {task.assignee ? (
                      <span className="flex items-center gap-2">
                        <Avatar user={task.assignee} size="sm" />
                        <span className="text-zinc-700">{task.assignee.name}</span>
                      </span>
                    ) : (
                      <span className="text-zinc-400">Unassigned</span>
                    )}
                  </td>
                  <td
                    className={cn(
                      "px-4 py-3 whitespace-nowrap",
                      task.status !== "done" && isOverdue(task.dueDate, today)
                        ? "font-medium text-rose-600"
                        : "text-zinc-500",
                    )}
                  >
                    {task.dueDate ? formatDate(task.dueDate) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      <Pagination
        page={page}
        pageCount={pageCount}
        total={total}
        searchParams={rawSearchParams}
        basePath={`/projects/${project.id}/list`}
      />
    </>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-full" />
      <SkeletonList rows={6} label="Loading tasks" />
    </div>
  );
}
