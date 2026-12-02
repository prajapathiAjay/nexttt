"use client";

import { useActionState } from "react";
import { register } from "@/lib/actions/auth";
import { initialFormState } from "@/lib/types";
import { Field, FormMessage, Input } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit-button";

export function RegisterForm() {
  const [state, formAction] = useActionState(register, initialFormState);

  return (
    <form action={formAction} className="mt-6 space-y-4" noValidate>
      <FormMessage state={state} />
      <Field label="Name" name="name" errors={state.fieldErrors?.name}>
        {(props) => <Input {...props} autoComplete="name" required defaultValue={state.values?.name} />}
      </Field>
      <Field label="Email" name="email" errors={state.fieldErrors?.email}>
        {(props) => <Input {...props} type="email" autoComplete="email" required defaultValue={state.values?.email} />}
      </Field>
      <Field
        label="Password"
        name="password"
        errors={state.fieldErrors?.password}
        hint="At least 8 characters, with a letter and a number."
      >
        {(props) => <Input {...props} type="password" autoComplete="new-password" required />}
      </Field>
      <SubmitButton className="w-full" pendingText="Creating account…">
        Create account
      </SubmitButton>
    </form>
  );
}
