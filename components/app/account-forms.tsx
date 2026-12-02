"use client";

import { useActionState, useEffect, useRef } from "react";
import { changePassword, updateProfile } from "@/lib/actions/users";
import { initialFormState } from "@/lib/types";
import { Field, FormMessage, Input } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit-button";

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const [state, formAction] = useActionState(updateProfile, initialFormState);
  return (
    <form action={formAction} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <Field label="Name" name="name" errors={state.fieldErrors?.name}>
        {(props) => <Input {...props} required defaultValue={state.values?.name ?? name} autoComplete="name" />}
      </Field>
      <Field label="Email" name="email" hint="Email can't be changed.">
        {(props) => <Input {...props} value={email} readOnly disabled />}
      </Field>
      <SubmitButton>Save profile</SubmitButton>
    </form>
  );
}

export function PasswordForm() {
  const [state, formAction] = useActionState(changePassword, initialFormState);
  const formRef = useRef<HTMLFormElement>(null);

  // Clear the fields after a successful change.
  useEffect(() => {
    if (state.status === "success") formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <Field label="Current password" name="currentPassword" errors={state.fieldErrors?.currentPassword}>
        {(props) => <Input {...props} type="password" autoComplete="current-password" required />}
      </Field>
      <Field
        label="New password"
        name="newPassword"
        errors={state.fieldErrors?.newPassword}
        hint="At least 8 characters, with a letter and a number."
      >
        {(props) => <Input {...props} type="password" autoComplete="new-password" required />}
      </Field>
      <Field label="Confirm new password" name="confirmPassword" errors={state.fieldErrors?.confirmPassword}>
        {(props) => <Input {...props} type="password" autoComplete="new-password" required />}
      </Field>
      <SubmitButton pendingText="Changing…">Change password</SubmitButton>
    </form>
  );
}
