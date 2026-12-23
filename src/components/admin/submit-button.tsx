"use client";

import { useFormStatus } from "react-dom";

// A submit button that dims while its form is saving.
export function SubmitButton({ children, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${className ?? ""} disabled:opacity-50`} {...props}>
      {children}
    </button>
  );
}
