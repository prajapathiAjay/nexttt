"use client";

import { useActionState } from "react";
import { login } from "@/lib/actions/auth";
import { initialFormState } from "@/lib/types";
import { Field, FormMessage, Input } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit-button";

export function LoginForm({ from, expired }: { from: string; expired: boolean }) {
  // useActionState wires the form to the Server Action and gives back whatever it returned.
  const [state, formAction] = useActionState(login, initialFormState);

  return (
    // action={formAction}: the form also works before JavaScript loads (progressive enhancement).
    <form action={formAction} className="mt-6 space-y-4" noValidate>
      {/* Where to go after logging in; the action validates it before redirecting. */}
      <input type="hidden" name="from" value={from} />

      {expired && state.status === "idle" && (
        <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-amber-200">
          Your session ended. Please log in again.
        </p>
      )}
      <FormMessage state={state} />

      <Field label="Email" name="email" errors={state.fieldErrors?.email}>
        {(props) => <Input {...props} type="email" autoComplete="email" required defaultValue={state.values?.email} />}
      </Field>
      <Field label="Password" name="password" errors={state.fieldErrors?.password}>
        {(props) => <Input {...props} type="password" autoComplete="current-password" required />}
      </Field>

      <SubmitButton className="w-full" pendingText="Logging in…">
        Log in
      </SubmitButton>
      <p className="text-center text-xs text-zinc-500">
        Demo: <code>ava@taskflow.dev</code> / <code>password123</code> (after <code>npm run seed</code>)
      </p>
    </form>
  );
}
