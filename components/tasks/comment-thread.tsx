"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { addComment, deleteComment } from "@/lib/actions/tasks";
import type { Comment, CurrentUser } from "@/lib/types";
import { Avatar } from "@/components/ui/badges";
import { Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

type OptimisticComment = Comment & { pending?: boolean };

/**
 * New comments appear instantly (greyed out) while the Server Action saves them. Once it
 * finishes, updateTag() on the server refreshes the real list and the placeholder is replaced.
 */
export function CommentThread({
  projectId,
  taskId,
  comments,
  currentUser,
  canModerate,
}: {
  projectId: string;
  taskId: string;
  comments: Comment[];
  currentUser: Pick<CurrentUser, "id" | "name">;
  canModerate: boolean;
}) {
  const [optimistic, addOptimistic] = useOptimistic<OptimisticComment[], OptimisticComment>(
    comments,
    (list, comment) => [...list, comment],
  );
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  function submit(formData: FormData) {
    const body = String(formData.get("body") ?? "").trim();
    if (!body) return;
    setError(null);
    formRef.current?.reset();
    startTransition(async () => {
      addOptimistic({
        id: `temp-${Date.now()}`,
        body,
        createdAt: new Date().toISOString(),
        author: currentUser,
        pending: true,
      });
      const result = await addComment(projectId, taskId, body);
      if (!result.ok) setError(result.error);
    });
  }

  function remove(commentId: string) {
    if (!confirm("Delete this comment?")) return;
    startTransition(async () => {
      try {
        await deleteComment(projectId, taskId, commentId);
      } catch {
        setError("Couldn't delete the comment.");
      }
    });
  }

  return (
    <section aria-labelledby="comments-heading" className="mt-8">
      <h2 id="comments-heading" className="mb-4 font-semibold text-zinc-900">
        Comments <span className="text-sm font-normal text-zinc-400">({optimistic.length})</span>
      </h2>
      <ol className="space-y-4">
        {optimistic.map((c) => (
          <li key={c.id} className={c.pending ? "opacity-60" : undefined}>
            <div className="flex gap-3">
              <Avatar user={c.author} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-sm">
                  <span className="font-medium text-zinc-900">{c.author.name}</span>{" "}
                  <span className="text-xs text-zinc-400">{c.pending ? "Sending…" : formatDate(c.createdAt)}</span>
                  {!c.pending && (c.author.id === currentUser.id || canModerate) && (
                    <button
                      type="button"
                      onClick={() => remove(c.id)}
                      className="ml-2 text-xs text-zinc-400 hover:text-rose-600"
                    >
                      Delete
                    </button>
                  )}
                </p>
                {/* Rendered as text, never as HTML: React escapes it, so comments can't inject scripts. */}
                <p className="mt-1 text-sm whitespace-pre-wrap text-zinc-700">{c.body}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>

      <form ref={formRef} action={submit} className="mt-6 space-y-2">
        <label htmlFor="comment-body" className="sr-only">
          Add a comment
        </label>
        <Textarea id="comment-body" name="body" rows={3} required maxLength={2000} placeholder="Write a comment…" />
        {error && (
          <p role="alert" className="text-sm text-rose-600">
            {error}
          </p>
        )}
        <div className="flex justify-end">
          <Button type="submit" size="sm" disabled={isPending}>
            Comment
          </Button>
        </div>
      </form>
    </section>
  );
}
