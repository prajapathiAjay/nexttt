"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition, type DragEvent } from "react";
import { updateTaskStatus } from "@/lib/actions/tasks";
import { STATUSES, type TaskStatus } from "@/lib/constants";
import type { Task } from "@/lib/types";
import { Avatar, PriorityBadge } from "@/components/ui/badges";
import { cn, formatDate, isOverdue } from "@/lib/utils";

type Move = { taskId: string; status: TaskStatus };

/**
 * Kanban board with optimistic updates:
 * 1. The card moves immediately (useOptimistic).
 * 2. The Server Action saves the change and calls updateTag(), so the server sends fresh tasks.
 * 3. When the transition ends, the optimistic state is replaced by that real data.
 *    If the action failed, the card snaps back and an error is shown.
 */
export function Board({ projectId, tasks, today }: { projectId: string; tasks: Task[]; today: string }) {
  const [optimisticTasks, applyMove] = useOptimistic(tasks, (current, move: Move) =>
    current.map((t) => (t.id === move.taskId ? { ...t, status: move.status } : t)),
  );
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null);

  function moveTask(taskId: string, status: TaskStatus) {
    const task = optimisticTasks.find((t) => t.id === taskId);
    if (!task || task.status === status) return;
    setError(null);
    startTransition(async () => {
      applyMove({ taskId, status });
      try {
        const result = await updateTaskStatus(projectId, taskId, status);
        if (!result.ok) setError(result.error);
      } catch {
        setError("Couldn't save that change. Check your connection and try again.");
      }
    });
  }

  function onDrop(e: DragEvent, status: TaskStatus) {
    e.preventDefault();
    setDragOver(null);
    const taskId = e.dataTransfer.getData("text/plain");
    if (taskId) moveTask(taskId, status);
  }

  return (
    <>
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between rounded-lg bg-rose-50 px-4 py-2 text-sm text-rose-700 ring-1 ring-rose-200"
        >
          {error}
          <button type="button" onClick={() => setError(null)} className="font-medium underline">
            Dismiss
          </button>
        </div>
      )}
      <div className="grid gap-4 overflow-x-auto md:grid-cols-2 xl:grid-cols-4">
        {STATUSES.map((column) => {
          const columnTasks = optimisticTasks.filter((t) => t.status === column.value);
          return (
            <section
              key={column.value}
              aria-label={column.label}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(column.value);
              }}
              onDragLeave={() => setDragOver(null)}
              onDrop={(e) => onDrop(e, column.value)}
              className={cn(
                "flex min-h-64 flex-col rounded-xl bg-zinc-100/80 p-3 transition-colors",
                dragOver === column.value && "bg-brand-50 ring-brand-300 ring-2",
              )}
            >
              <h2 className="mb-3 flex items-center justify-between px-1 text-sm font-semibold text-zinc-700">
                {column.label}
                <span className="rounded-full bg-white px-2 text-xs font-medium text-zinc-500">
                  {columnTasks.length}
                </span>
              </h2>
              <ul className="space-y-2">
                {columnTasks.map((task) => (
                  <TaskCard key={task.id} task={task} today={today} onMove={moveTask} />
                ))}
              </ul>
              {columnTasks.length === 0 && (
                <p className="px-1 py-6 text-center text-xs text-zinc-400">Drop tasks here</p>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

function TaskCard({
  task,
  today,
  onMove,
}: {
  task: Task;
  today: string;
  onMove: (taskId: string, status: TaskStatus) => void;
}) {
  const overdue = task.status !== "done" && isOverdue(task.dueDate, today);
  return (
    <li
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", task.id);
        e.dataTransfer.effectAllowed = "move";
      }}
      className="cursor-grab rounded-lg border border-zinc-200 bg-white p-3 shadow-sm active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2">
        {/* This link is intercepted by @modal/(.)tasks/[taskNumber]: it opens a dialog, not a new page. */}
        <Link
          href={`/projects/${task.projectId}/tasks/${task.number}`}
          className="hover:text-brand-700 text-sm font-medium text-zinc-900"
        >
          {task.title}
        </Link>
        {task.assignee && <Avatar user={task.assignee} size="sm" />}
      </div>
      <div className="mt-3 flex items-center gap-3 text-xs">
        <span className="font-mono text-zinc-400">{task.code}</span>
        <PriorityBadge priority={task.priority} />
        {task.dueDate && (
          <span className={cn("ml-auto", overdue ? "font-medium text-rose-600" : "text-zinc-500")}>
            {formatDate(task.dueDate)}
          </span>
        )}
      </div>
      {/* Keyboard and touch friendly alternative to dragging. */}
      <label className="sr-only" htmlFor={`status-${task.id}`}>
        Status of {task.code}
      </label>
      <select
        id={`status-${task.id}`}
        value={task.status}
        onChange={(e) => onMove(task.id, e.target.value as TaskStatus)}
        className="mt-2 w-full rounded-md border-0 bg-zinc-50 py-1 text-xs text-zinc-600 ring-1 ring-zinc-200"
      >
        {STATUSES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
    </li>
  );
}
