"use client";

import { useActionState } from "react";
import { PROJECT_COLORS } from "@/lib/constants";
import { initialFormState, type FormState, type Project } from "@/lib/types";
import { Field, FormMessage, Input, Textarea } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit-button";
import { ProjectDot } from "@/components/ui/badges";

type Props = {
  /** createProject, or updateProject already bound to a project id. */
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  project?: Project;
  submitLabel: string;
  disabled?: boolean;
};

export function ProjectForm({ action, project, submitLabel, disabled }: Props) {
  const [state, formAction] = useActionState(action, initialFormState);
  // After a failed submit, show what was typed; otherwise the saved project's values.
  const value = (key: keyof Project & string) => state.values?.[key] ?? (project?.[key] as string | undefined) ?? "";

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <fieldset disabled={disabled} className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-[1fr_120px]">
          <Field label="Name" name="name" errors={state.fieldErrors?.name}>
            {(props) => <Input {...props} required defaultValue={value("name")} placeholder="Website redesign" />}
          </Field>
          <Field label="Key" name="key" errors={state.fieldErrors?.key} hint="Prefix for task ids">
            {(props) => (
              <Input
                {...props}
                required
                defaultValue={value("key")}
                placeholder="WEB"
                maxLength={5}
                className="font-mono uppercase"
              />
            )}
          </Field>
        </div>
        <Field label="Description" name="description" errors={state.fieldErrors?.description}>
          {(props) => (
            <Textarea
              {...props}
              rows={3}
              defaultValue={value("description")}
              placeholder="What is this project about?"
            />
          )}
        </Field>
        <fieldset>
          <legend className="text-sm font-medium text-zinc-700">Color</legend>
          <div className="mt-2 flex gap-2">
            {PROJECT_COLORS.map((color) => (
              <label
                key={color}
                className="has-checked:ring-brand-500 cursor-pointer rounded-lg p-2 ring-1 ring-zinc-200 has-checked:ring-2"
              >
                <input
                  type="radio"
                  name="color"
                  value={color}
                  defaultChecked={(value("color") || "indigo") === color}
                  className="sr-only"
                />
                <ProjectDot color={color} className="size-4" />
                <span className="sr-only">{color}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <SubmitButton>{submitLabel}</SubmitButton>
      </fieldset>
    </form>
  );
}
