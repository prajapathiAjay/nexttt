import type { Metadata } from "next";
import { Suspense } from "react";
import { getProjectOrNotFound } from "@/lib/dal/projects";
import { createTask } from "@/lib/actions/tasks";
import { TaskForm } from "@/components/tasks/task-form";
import { Card, SkeletonList } from "@/components/ui/misc";

export const metadata: Metadata = { title: "New task" };

export default function NewTaskPage({ params }: PageProps<"/projects/[projectId]/new">) {
  return (
    <Card className="mx-auto max-w-2xl p-6 sm:p-8">
      <h1 className="mb-6 text-xl font-semibold">New task</h1>
      <Suspense fallback={<SkeletonList rows={5} label="Loading form" />}>
        <NewTaskForm params={params} />
      </Suspense>
    </Card>
  );
}

async function NewTaskForm({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const { project } = await getProjectOrNotFound(projectId);
  return (
    <TaskForm
      action={createTask.bind(null, project.id)}
      members={project.members}
      cancelHref={`/projects/${project.id}`}
      submitLabel="Create task"
    />
  );
}
