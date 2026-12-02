import { Suspense } from "react";
import { getTaskPageData } from "@/lib/dal/task-page";
import { TaskDetail } from "@/components/tasks/task-detail";
import { Modal } from "@/components/ui/modal";
import { SkeletonList } from "@/components/ui/misc";

/**
 * Intercepting route. "(.)tasks" means: when you navigate from inside this project
 * (client-side, e.g. clicking a card on the board) to /projects/:id/tasks/:n, render THIS
 * in the @modal slot instead of replacing the page. The URL still changes, so the link is
 * shareable. A reload or a direct visit skips the interception and shows the full page.
 */
export default function TaskModal({ params }: PageProps<"/projects/[projectId]/tasks/[taskNumber]">) {
  return (
    // Modal reads usePathname(), so it also needs a boundary (it's only ever shown after a
    // client navigation, where the URL is already known and this resolves immediately).
    <Suspense fallback={null}>
      <Modal title="Task">
        <Suspense fallback={<SkeletonList rows={5} label="Loading task" />}>
          <TaskModalContent params={params} />
        </Suspense>
      </Modal>
    </Suspense>
  );
}

async function TaskModalContent({ params }: { params: Promise<{ projectId: string; taskNumber: string }> }) {
  const { projectId, taskNumber } = await params;
  const { project, user, canManage, task } = await getTaskPageData(projectId, taskNumber);
  return <TaskDetail project={project} task={task} user={user} canManage={canManage} inModal />;
}
