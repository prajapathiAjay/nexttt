"use client";

import { useTransition } from "react";
import { Button } from "./button";

/**
 * Runs a Server Action after the user confirms. Used for destructive actions such as
 * deleting a task or project. The action usually redirects when it finishes.
 */
export function ConfirmButton({
  action,
  confirmText,
  children,
  pendingText = "Working…",
  variant = "danger",
}: {
  action: () => Promise<unknown>;
  confirmText: string;
  children: React.ReactNode;
  pendingText?: string;
  variant?: "danger" | "secondary" | "ghost";
}) {
  const [isPending, startTransition] = useTransition();
  return (
    <Button
      variant={variant}
      size="sm"
      disabled={isPending}
      onClick={() => {
        if (confirm(confirmText)) {
          startTransition(async () => {
            await action();
          });
        }
      }}
    >
      {isPending ? pendingText : children}
    </Button>
  );
}
