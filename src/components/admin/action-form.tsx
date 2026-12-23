"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Check, Copy, MessageCircle } from "lucide-react";
import { useModal } from "./modal";
import { toast } from "./toaster";

export type FormState = {
  error?: string;
  ok?: string;
  at?: number;
  link?: string;
  whatsapp?: string;
};
type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

// A form that runs a server action and shows its success or error message.
// resetOnSuccess clears the inputs after saving; closeOnSuccess closes the surrounding <Modal>
// and shows the success message as a toast instead. toastOnSuccess (for long, full-page forms)
// shows success as a toast and puts errors at the top of the form, where they are seen.
export function ActionForm({
  action,
  children,
  className = "",
  resetOnSuccess = false,
  closeOnSuccess = false,
  toastOnSuccess = false,
  confirm,
}: {
  action: Action;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  closeOnSuccess?: boolean;
  toastOnSuccess?: boolean;
  confirm?: string;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(action, {});
  const ref = useRef<HTMLFormElement>(null);
  const modal = useModal();
  const closing = closeOnSuccess && !!modal;
  const toasting = closing || toastOnSuccess;

  useEffect(() => {
    if (!state.ok) return;
    if (toasting) toast(state.ok);
    if (closing) {
      modal?.close();
    } else if (resetOnSuccess) {
      ref.current?.reset();
    }
  }, [state, resetOnSuccess, closing, toasting, modal]);

  const message = state.error ?? (toasting ? undefined : state.ok);
  const notice = message && (
    <p
      role={state.error ? "alert" : "status"}
      className={`col-span-full basis-full rounded-lg px-3 py-2 text-sm font-medium ${state.error ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"}`}
    >
      {message}
    </p>
  );
  return (
    <form
      ref={ref}
      action={formAction}
      onSubmit={
        confirm
          ? (e) => !window.confirm(confirm) && e.preventDefault()
          : undefined
      }
      className={className}
    >
      {toastOnSuccess && notice}
      {children}
      {!toastOnSuccess && notice}
      {state.link && !closing && (
        <CopyLink link={state.link} whatsapp={state.whatsapp} />
      )}
    </form>
  );
}

// A link for staff to send to someone by WhatsApp or email.
export function CopyLink({
  link,
  whatsapp,
}: {
  link: string;
  whatsapp?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex basis-full flex-wrap items-center gap-2 rounded-lg border border-line bg-surface p-2">
      <input
        readOnly
        value={link}
        onFocus={(e) => e.currentTarget.select()}
        aria-label="Sign-in link"
        className="min-w-0 flex-1 bg-transparent px-1 font-mono text-xs text-ink outline-none"
      />
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(link);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-white hover:bg-ink-dark"
      >
        {copied ? (
          <Check className="h-3.5 w-3.5" />
        ) : (
          <Copy className="h-3.5 w-3.5" />
        )}{" "}
        {copied ? "Copied" : "Copy link"}
      </button>
      {whatsapp && (
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#25D366] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1fb857]"
        >
          <MessageCircle className="h-3.5 w-3.5" /> Send on WhatsApp
        </a>
      )}
    </div>
  );
}
