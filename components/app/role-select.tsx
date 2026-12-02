"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setUserRole } from "@/lib/actions/users";
import type { Role } from "@/lib/constants";

export function RoleSelect({ userId, role, name }: { userId: string; role: Role; name: string }) {
  const [optimisticRole, setOptimisticRole] = useOptimistic(role);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div>
      <label htmlFor={`role-${userId}`} className="sr-only">
        Role for {name}
      </label>
      <select
        id={`role-${userId}`}
        value={optimisticRole}
        disabled={isPending}
        onChange={(e) => {
          const next = e.target.value as Role;
          setError(null);
          startTransition(async () => {
            setOptimisticRole(next);
            try {
              await setUserRole(userId, next);
            } catch {
              // In production, thrown Server Action errors arrive without their message.
              setError("Couldn't change the role. There must always be at least one admin.");
            }
          });
        }}
        className="rounded-md border-zinc-300 py-1 text-sm ring-1 ring-zinc-200"
      >
        <option value="member">Member</option>
        <option value="admin">Admin</option>
      </select>
      {error && <p className="mt-1 max-w-48 text-xs text-rose-600">{error}</p>}
    </div>
  );
}
