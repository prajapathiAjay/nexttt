import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/dal/auth";
import { getDashboardStats, getMyTasks, getRecentActivity } from "@/lib/dal/dashboard";
import { Card, EmptyState, PageHeader, Skeleton, SkeletonList } from "@/components/ui/misc";
import { Avatar, PriorityBadge, StatusBadge } from "@/components/ui/badges";
import { LinkButton } from "@/components/ui/button";
import { WidgetErrorBoundary } from "@/components/dashboard/widget-error-boundary";
import { cn, formatDate, isOverdue, timeAgo } from "@/lib/utils";
import { getToday } from "@/lib/today";

export const metadata: Metadata = { title: "Dashboard" };

/**
 * Streaming: the page shell (headings, card outlines) is sent immediately. Each widget
 * fetches its own data and streams into its <Suspense> slot when ready, so one slow
 * query doesn't hold up the others.
 */
export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <Suspense fallback={<PageHeader title="Dashboard" description="Loading…" />}>
        <Greeting />
      </Suspense>

      <Suspense fallback={<StatsSkeleton />}>
        <StatCards />
      </Suspense>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <section className="lg:col-span-3" aria-labelledby="my-tasks">
          <h2 id="my-tasks" className="mb-3 font-semibold text-zinc-900">
            Assigned to you
          </h2>
          <Suspense fallback={<SkeletonList rows={5} label="Loading your tasks" />}>
            <MyTasks />
          </Suspense>
        </section>

        <section className="lg:col-span-2" aria-labelledby="activity">
          <h2 id="activity" className="mb-3 font-semibold text-zinc-900">
            Recent activity
          </h2>
          {/* If the feed fails, only this card shows an error; the rest of the dashboard still works. */}
          <WidgetErrorBoundary title="Couldn't load activity">
            <Suspense fallback={<SkeletonList rows={6} label="Loading activity" />}>
              <ActivityFeed />
            </Suspense>
          </WidgetErrorBoundary>
        </section>
      </div>
    </div>
  );
}

async function Greeting() {
  const user = await getCurrentUser();
  return (
    <PageHeader
      title={`Hi, ${user?.name.split(" ")[0] ?? "there"}`}
      description="Here's what's happening across your projects."
    />
  );
}

async function StatCards() {
  const stats = await getDashboardStats();
  const cards = [
    { label: "Your open tasks", value: stats.assignedOpen },
    { label: "Overdue", value: stats.overdue, alert: stats.overdue > 0 },
    { label: "Done in the last 7 days", value: stats.completedThisWeek },
    { label: "Open across projects", value: stats.openInProjects, hint: `${stats.projects} projects` },
  ];
  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.label} className="p-5">
          <dt className="text-sm text-zinc-500">{card.label}</dt>
          <dd className={cn("mt-2 text-3xl font-semibold", card.alert ? "text-rose-600" : "text-zinc-900")}>
            {card.value}
          </dd>
          {card.hint && <dd className="mt-1 text-xs text-zinc-400">{card.hint}</dd>}
        </Card>
      ))}
    </dl>
  );
}

function StatsSkeleton() {
  return (
    <div role="status" aria-label="Loading stats" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-26.5 rounded-xl" />
      ))}
    </div>
  );
}

async function MyTasks() {
  const tasks = await getMyTasks();
  if (tasks.length === 0) {
    return (
      <EmptyState
        title="Nothing assigned to you"
        description="Tasks assigned to you will show up here."
        action={
          <LinkButton href="/projects" variant="secondary" size="sm">
            Browse projects
          </LinkButton>
        }
      />
    );
  }

  const today = await getToday();
  return (
    <Card>
      <ul className="divide-y divide-zinc-100">
        {tasks.map((task) => (
          <li key={task.id}>
            <Link
              href={`/projects/${task.projectId}/tasks/${task.number}`}
              className="flex items-center gap-3 px-4 py-3 hover:bg-zinc-50"
            >
              <span className="w-16 shrink-0 font-mono text-xs text-zinc-400">{task.code}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-zinc-900">{task.title}</span>
              <PriorityBadge priority={task.priority} />
              <StatusBadge status={task.status} />
              {task.dueDate && (
                <span
                  className={cn(
                    "hidden w-24 text-right text-xs sm:block",
                    isOverdue(task.dueDate, today) ? "font-medium text-rose-600" : "text-zinc-500",
                  )}
                >
                  {formatDate(task.dueDate)}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

async function ActivityFeed() {
  const { items, fetchedAt } = await getRecentActivity();
  if (items.length === 0)
    return <EmptyState title="No activity yet" description="Changes in your projects will appear here." />;

  return (
    <Card>
      <ol className="divide-y divide-zinc-100">
        {items.map((item) => (
          <li key={item.id} className="flex gap-3 px-4 py-3">
            <Avatar user={item.actor} size="sm" />
            <div className="min-w-0 text-sm">
              <p className="text-zinc-700">
                <span className="font-medium text-zinc-900">{item.actor.name}</span>{" "}
                {item.href ? (
                  <Link href={item.href} className="hover:text-brand-600 hover:underline">
                    {item.message}
                  </Link>
                ) : (
                  item.message
                )}
              </p>
              <p className="mt-0.5 text-xs text-zinc-400">
                {item.projectName} · <time dateTime={item.createdAt}>{timeAgo(item.createdAt, fetchedAt)}</time>
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
