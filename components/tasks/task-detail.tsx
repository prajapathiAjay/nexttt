import { getComments } from "@/lib/dal/tasks";
import { deleteTask } from "@/lib/actions/tasks";
import type { CurrentUser, Project, Task } from "@/lib/types";
import { Avatar, PriorityBadge, StatusBadge } from "@/components/ui/badges";
import { LinkButton } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { CommentThread } from "./comment-thread";
import { cn, formatDate, isOverdue } from "@/lib/utils";
import { getToday } from "@/lib/today";

/**
 * Server Component shared by the full task page and the modal. It fetches its own comments,
 * so both places get the same behaviour from one component.
 */
export async function TaskDetail({
  project,
  task,
  user,
  canManage,
  inModal = false,
}: {
  project: Project;
  task: Task;
  user: CurrentUser;
  canManage: boolean;
  inModal?: boolean;
}) {
  const [comments, today] = await Promise.all([getComments(task), getToday()]);
  const canDelete = canManage || task.createdBy?.id === user.id;
  const overdue = task.status !== "done" && isOverdue(task.dueDate, today);
  // Server Actions with arguments bound on the server. The bound ids are encrypted, but the
  // action still re-checks permissions because anyone can call it.
  const removeTask = deleteTask.bind(null, project.id, task.id);

  return (
    <article>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-sm text-zinc-400">{task.code}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">{task.title}</h1>
        </div>
        <div className="flex gap-2">
          {inModal && (
            // A plain <a> forces a full page load; a <Link> here would be intercepted into the modal again.
            <a
              href={`/projects/${project.id}/tasks/${task.number}`}
              className="self-center px-2 text-sm text-zinc-500 hover:text-zinc-900"
            >
              Open full page
            </a>
          )}
          <LinkButton href={`/projects/${project.id}/tasks/${task.number}/edit`} variant="secondary" size="sm">
            Edit
          </LinkButton>
          {canDelete && (
            <ConfirmButton
              action={removeTask}
              confirmText={`Delete ${task.code}? Its comments will be deleted too.`}
              pendingText="Deleting…"
            >
              Delete
            </ConfirmButton>
          )}
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl bg-zinc-50 p-4 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-zinc-500">Status</dt>
          <dd className="mt-1">
            <StatusBadge status={task.status} />
          </dd>
        </div>
        <div>
          <dt className="text-xs text-zinc-500">Priority</dt>
          <dd className="mt-1">
            <PriorityBadge priority={task.priority} />
          </dd>
        </div>
        <div>
          <dt className="text-xs text-zinc-500">Assignee</dt>
          <dd className="mt-1 flex items-center gap-2">
            {task.assignee ? (
              <>
                <Avatar user={task.assignee} size="sm" />
                {task.assignee.name}
              </>
            ) : (
              <span className="text-zinc-400">Unassigned</span>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-zinc-500">Due</dt>
          <dd className={cn("mt-1", overdue && "font-medium text-rose-600")}>
            {task.dueDate ? formatDate(task.dueDate) : <span className="text-zinc-400">No due date</span>}
            {overdue && " · overdue"}
          </dd>
        </div>
      </dl>

      <div className="mt-6">
        <h2 className="sr-only">Description</h2>
        {task.description ? (
          <p className="text-sm whitespace-pre-wrap text-zinc-700">{task.description}</p>
        ) : (
          <p className="text-sm text-zinc-400">No description.</p>
        )}
      </div>

      <p className="mt-6 text-xs text-zinc-400">
        Created by {task.createdBy?.name ?? "a deleted user"} on {formatDate(task.createdAt)} · updated{" "}
        {formatDate(task.updatedAt)}
      </p>

      <CommentThread
        projectId={project.id}
        taskId={task.id}
        comments={comments}
        currentUser={{ id: user.id, name: user.name }}
        canModerate={canManage}
      />
    </article>
  );
}
