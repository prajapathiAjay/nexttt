import type { Metadata } from "next";
import { Suspense } from "react";
import { getProjectOrNotFound } from "@/lib/dal/projects";
import { getBoardTasks } from "@/lib/dal/tasks";
import { Board } from "@/components/tasks/board";
import { Skeleton } from "@/components/ui/misc";
import { getToday } from "@/lib/today";

// Dynamic metadata: the browser tab shows the project's name.
export async function generateMetadata({ params }: PageProps<"/projects/[projectId]">): Promise<Metadata> {
  const { projectId } = await params;
  const { project } = await getProjectOrNotFound(projectId);
  return { title: `${project.name} board` };
}

export default function BoardPage({ params }: PageProps<"/projects/[projectId]">) {
  return (
    <Suspense fallback={<BoardSkeleton />}>
      <BoardLoader params={params} />
    </Suspense>
  );
}

async function BoardLoader({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const { project } = await getProjectOrNotFound(projectId);
  const [tasks, today] = await Promise.all([getBoardTasks(project), getToday()]);
  // The server fetches; the Client Component only handles dragging and optimistic updates.
  return <Board projectId={project.id} tasks={tasks} today={today} />;
}

function BoardSkeleton() {
  return (
    <div role="status" aria-label="Loading board" className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-80 rounded-xl" />
      ))}
    </div>
  );
}
