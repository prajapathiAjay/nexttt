import { Suspense } from "react";
import { getProjectOrNotFound } from "@/lib/dal/projects";
import { ProjectTabs } from "@/components/projects/project-tabs";
import { LinkButton } from "@/components/ui/button";
import { PageHeader, Skeleton } from "@/components/ui/misc";
import { Avatar, ProjectDot } from "@/components/ui/badges";

/**
 * Shared by the board, list, settings and task pages of one project.
 *
 * - The tabs read the URL on the client (useParams), so they need no data from the server.
 * - The header needs the project from the database, so it streams in behind <Suspense>.
 *   `params` is passed down as a promise and only awaited inside that boundary.
 * - `modal` is the @modal parallel route slot: when you click a task on the board, the
 *   intercepted route @modal/(.)tasks/[taskNumber] fills it and the task opens as a dialog.
 */
export default function ProjectLayout({ children, modal, params }: LayoutProps<"/projects/[projectId]">) {
  return (
    <div className="mx-auto max-w-7xl">
      <Suspense fallback={<HeaderSkeleton />}>
        <ProjectHeader params={params} />
      </Suspense>
      {/* useParams() in the tabs needs the URL, which isn't known during prerendering. */}
      <Suspense fallback={<Skeleton className="mb-6 h-[41px] w-full" />}>
        <ProjectTabs />
      </Suspense>
      {children}
      {modal}
    </div>
  );
}

async function ProjectHeader({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const { project } = await getProjectOrNotFound(projectId);

  return (
    <PageHeader
      title={
        <span className="flex items-center gap-2">
          <ProjectDot color={project.color} className="size-3" />
          {project.name}
          <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs font-normal text-zinc-500">
            {project.key}
          </span>
        </span>
      }
      description={project.description || undefined}
      actions={
        <>
          <div className="mr-2 hidden -space-x-1.5 sm:flex">
            {project.members.slice(0, 6).map((m) => (
              <span key={m.id} className="rounded-full ring-2 ring-zinc-50">
                <Avatar user={m} size="sm" />
              </span>
            ))}
          </div>
          <a href={`/api/projects/${project.id}/export`} className="text-sm text-zinc-500 hover:text-zinc-900" download>
            Export CSV
          </a>
          <LinkButton href={`/projects/${project.id}/new`}>New task</LinkButton>
        </>
      }
    />
  );
}

function HeaderSkeleton() {
  return (
    <div className="mb-6 space-y-2">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-96 max-w-full" />
    </div>
  );
}
