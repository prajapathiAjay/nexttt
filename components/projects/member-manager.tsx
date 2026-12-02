"use client";

import { useActionState, useTransition } from "react";
import { addMember, removeMember } from "@/lib/actions/projects";
import { initialFormState, type Project, type UserSummary } from "@/lib/types";
import { Avatar } from "@/components/ui/badges";
import { FormMessage, Select } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit-button";

export function MemberManager({
  project,
  directory,
  canManage,
}: {
  project: Project;
  directory: UserSummary[];
  canManage: boolean;
}) {
  const [state, formAction] = useActionState(addMember.bind(null, project.id), initialFormState);
  const [isRemoving, startTransition] = useTransition();
  const candidates = directory.filter((u) => !project.members.some((m) => m.id === u.id));

  return (
    <div className="space-y-4">
      <ul className="divide-y divide-zinc-100 rounded-lg ring-1 ring-zinc-200">
        {project.members.map((member) => (
          <li key={member.id} className="flex items-center gap-3 px-4 py-2.5">
            <Avatar user={member} size="sm" />
            <span className="flex-1 text-sm">{member.name}</span>
            {member.id === project.ownerId ? (
              <span className="text-xs text-zinc-400">Owner</span>
            ) : (
              canManage && (
                <button
                  type="button"
                  disabled={isRemoving}
                  onClick={() => {
                    if (confirm(`Remove ${member.name}? Their tasks in this project will become unassigned.`)) {
                      startTransition(() => removeMember(project.id, member.id));
                    }
                  }}
                  className="text-xs text-zinc-500 hover:text-rose-600 disabled:opacity-50"
                >
                  Remove
                </button>
              )
            )}
          </li>
        ))}
      </ul>

      {canManage && (
        <form action={formAction} className="space-y-2">
          <FormMessage state={state} />
          <div className="flex gap-2">
            <label htmlFor="add-member" className="sr-only">
              Add a member
            </label>
            <Select id="add-member" name="userId" defaultValue="" className="flex-1" disabled={candidates.length === 0}>
              <option value="" disabled>
                {candidates.length ? "Add a teammate…" : "Everyone is already a member"}
              </option>
              {candidates.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </Select>
            <SubmitButton variant="secondary" pendingText="Adding…" disabled={candidates.length === 0}>
              Add
            </SubmitButton>
          </div>
        </form>
      )}
    </div>
  );
}
