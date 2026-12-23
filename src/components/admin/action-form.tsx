"use client";

import { useActionState, useEffect, useRef } from "react";

export type FormState = { error?: string; ok?: string; at?: number };
type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

// A form that runs a server action and shows its success or error message.
// resetOnSuccess clears the inputs after a successful save (for "add" forms).
export function ActionForm({
  action,
  children,
  className = "",
  resetOnSuccess = false,
  confirm,
}: {
  action: Action;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  confirm?: string;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(action, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSuccess && state.ok) ref.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={ref}
      action={formAction}
      onSubmit={confirm ? (e) => !window.confirm(confirm) && e.preventDefault() : undefined}
      className={className}
    >
      {children}
      {(state.error || state.ok) && (
        <p
          role={state.error ? "alert" : "status"}
          className={`basis-full rounded-lg px-3 py-2 text-sm font-medium ${state.error ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"}`}
        >
          {state.error ?? state.ok}
        </p>
      )}
    </form>
  );
}
