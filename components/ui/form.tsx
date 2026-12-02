import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { FormState } from "@/lib/types";

const control =
  "block w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm shadow-sm placeholder:text-zinc-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 aria-invalid:border-rose-400";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(control, "py-2", className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(control, "h-10 pr-8", className)} {...props} />;
}

/** A labelled form control with its validation error, wired up for screen readers. */
export function Field({
  label,
  name,
  errors,
  hint,
  children,
}: {
  label: string;
  name: string;
  errors?: string[];
  hint?: string;
  children: (props: { id: string; name: string; "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode;
}) {
  const id = `field-${name}`;
  const errorId = `${id}-error`;
  const hasError = Boolean(errors?.length);
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-zinc-700">
        {label}
      </label>
      {children({
        id,
        name,
        "aria-invalid": hasError || undefined,
        "aria-describedby": hasError ? errorId : undefined,
      })}
      {hint && !hasError && <p className="text-xs text-zinc-500">{hint}</p>}
      {hasError && (
        <p id={errorId} className="text-xs text-rose-600">
          {errors![0]}
        </p>
      )}
    </div>
  );
}

/** The form-level message from a Server Action (success or error). */
export function FormMessage({ state }: { state: FormState }) {
  if (!state.message) return null;
  const isError = state.status === "error";
  return (
    <p
      role={isError ? "alert" : "status"}
      className={cn(
        "rounded-lg px-3 py-2 text-sm",
        isError
          ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
          : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
      )}
    >
      {state.message}
    </p>
  );
}
