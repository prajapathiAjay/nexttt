"use client";

import Link from "next/link";
import { useActionState } from "react";
import { PRIORITIES, STATUSES } from "@/lib/constants";
import { initialFormState, type FormState, type Task, type UserSummary } from "@/lib/types";
import { Field, FormMessage, Input, Select, Textarea } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit-button";
import { buttonClass } from "@/components/ui/button";

type Props = {
  /** createTask or updateTask with the ids already bound on the server. */
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  members: UserSummary[];
  task?: Task;
  cancelHref: string;
  submitLabel: string;
};

export function TaskForm({ action, members, task, cancelHref, submitLabel }: Props) {
  const [state, formAction] = useActionState(action, initialFormState);
  const v = state.values; // what was submitted, if the last attempt failed
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <Field label="Title" name="title" errors={errors.title}>
        {(props) => (
          <Input {...props} required autoFocus defaultValue={v?.title ?? task?.title} placeholder="What needs doing?" />
        )}
      </Field>
      <Field label="Description" name="description" errors={errors.description}>
        {(props) => (
          <Textarea
            {...props}
            rows={5}
            defaultValue={v?.description ?? task?.description}
            placeholder="Add details, links, acceptance criteria…"
          />
        )}
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Status" name="status" errors={errors.status}>
          {(props) => (
            <Select {...props} defaultValue={v?.status ?? task?.status ?? "todo"}>
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Priority" name="priority" errors={errors.priority}>
          {(props) => (
            <Select {...props} defaultValue={v?.priority ?? task?.priority ?? "medium"}>
              {PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Assignee" name="assigneeId" errors={errors.assigneeId}>
          {(props) => (
            <Select {...props} defaultValue={v?.assigneeId ?? task?.assignee?.id ?? ""}>
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Due date" name="dueDate" errors={errors.dueDate}>
          {(props) => <Input {...props} type="date" defaultValue={v?.dueDate ?? task?.dueDate ?? ""} />}
        </Field>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Link href={cancelHref} className={buttonClass("ghost")}>
          Cancel
        </Link>
        <SubmitButton>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
