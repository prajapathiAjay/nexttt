import type { Metadata } from "next";
import { Suspense } from "react";
import { getTaskPageData } from "@/lib/dal/task-page";
import { updateTask } from "@/lib/actions/tasks";
import { TaskForm } from "@/components/tasks/task-form";
import { Card, SkeletonList } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Edit task" };

type Props = PageProps<"/projects/[projectId]/tasks/[taskNumber]/edit">;

export default function EditTaskPage({ params }: Props) {
  return (
    <Card className="mx-auto max-w-2xl p-6 sm:p-8">
      <Suspense fallback={<SkeletonList rows={5} label="Loading task" />}>
        <EditTask params={params} />
      </Suspense>
    </Card>
  );
}

async function EditTask({ params }: { params: Props["params"] }) {
  const { projectId, taskNumber } = await params;
  const { project, task } = await getTaskPageData(projectId, taskNumber);
  return (
    <>
      <h1 className="mb-6 text-xl font-semibold">
        Edit <span className="font-mono text-zinc-400">{task.code}</span>
      </h1>
      <TaskForm
        action={updateTask.bind(null, project.id, task.id)}
        members={project.members}
        task={task}
        cancelHref={`/projects/${project.id}/tasks/${task.number}`}
        submitLabel="Save changes"
      />
    </>
  );
}
