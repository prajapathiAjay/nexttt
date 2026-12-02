import type { Metadata } from "next";
import { Suspense } from "react";
import { getTaskPageData } from "@/lib/dal/task-page";
import { TaskDetail } from "@/components/tasks/task-detail";
import { Card, SkeletonList } from "@/components/ui/misc";

type Props = PageProps<"/projects/[projectId]/tasks/[taskNumber]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { projectId, taskNumber } = await params;
  const { task } = await getTaskPageData(projectId, taskNumber);
  return { title: `${task.code}: ${task.title}` };
}

/**
 * The full task page: what you get on a reload, from a shared link, or from "Open full page".
 * Clicking a task on the board shows the same content in a modal instead (see @modal).
 */
export default function TaskPage({ params }: Props) {
  return (
    <Card className="mx-auto max-w-3xl p-6 sm:p-8">
      <Suspense fallback={<SkeletonList rows={5} label="Loading task" />}>
        <TaskContent params={params} />
      </Suspense>
    </Card>
  );
}

async function TaskContent({ params }: { params: Props["params"] }) {
  const { projectId, taskNumber } = await params;
  const { project, user, canManage, task } = await getTaskPageData(projectId, taskNumber);
  return <TaskDetail project={project} task={task} user={user} canManage={canManage} />;
}
