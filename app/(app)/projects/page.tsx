import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getMyProjects } from "@/lib/dal/projects";
import { LinkButton } from "@/components/ui/button";
import { Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/misc";
import { Avatar, ProjectDot } from "@/components/ui/badges";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Projects"
        description="Everything you're a member of."
        actions={<LinkButton href="/projects/new">New project</LinkButton>}
      />
      <Suspense fallback={<ProjectGridSkeleton />}>
        <ProjectGrid />
      </Suspense>
    </div>
  );
}

async function ProjectGrid() {
  const projects = await getMyProjects();
  if (projects.length === 0) {
    return (
      <EmptyState
        title="No projects yet"
        description="Create your first project to start tracking work."
        action={<LinkButton href="/projects/new">New project</LinkButton>}
      />
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((project) => {
        const total = project.openTasks + project.doneTasks;
        const percent = total ? Math.round((project.doneTasks / total) * 100) : 0;
        return (
          <li key={project.id}>
            <Link href={`/projects/${project.id}`} className="block h-full">
              <Card className="hover:border-brand-300 flex h-full flex-col p-5 transition hover:shadow-md">
                <div className="flex items-center gap-2">
                  <ProjectDot color={project.color} />
                  <h2 className="truncate font-semibold text-zinc-900">{project.name}</h2>
                  <span className="ml-auto rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs text-zinc-500">
                    {project.key}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 flex-1 text-sm text-zinc-500">
                  {project.description || "No description."}
                </p>
                <div className="mt-4">
                  <div className="flex justify-between text-xs text-zinc-500">
                    <span>{project.openTasks} open</span>
                    <span>{percent}% done</span>
                  </div>
                  <div
                    className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100"
                    role="progressbar"
                    aria-valuenow={percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${project.name} progress`}
                  >
                    <div className="bg-brand-500 h-full rounded-full" style={{ width: `${percent}%` }} />
                  </div>
                </div>
                <div className="mt-4 flex -space-x-1.5">
                  {project.members.slice(0, 5).map((m) => (
                    <span key={m.id} className="rounded-full ring-2 ring-white">
                      <Avatar user={m} size="sm" />
                    </span>
                  ))}
                  {project.members.length > 5 && (
                    <span className="pl-3 text-xs leading-6 text-zinc-500">+{project.members.length - 5}</span>
                  )}
                </div>
              </Card>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ProjectGridSkeleton() {
  return (
    <div role="status" aria-label="Loading projects" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-52 rounded-xl" />
      ))}
    </div>
  );
}
