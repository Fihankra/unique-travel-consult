"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { sendMessage } from "@/app/(site)/contact/actions";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { contactSubjects, destinationOptions, fundingOptions, studyLevels, type ContactFields, type ContactState } from "@/lib/contact";
import { site, whatsappLink } from "@/lib/site";

const initialState: ContactState = { status: "idle" };

export function ContactForm() {
  // Changing the key remounts the form, so "Send another message" starts fresh.
  const [formKey, setFormKey] = useState(0);
  return <ContactFormInner key={formKey} onReset={() => setFormKey((k) => k + 1)} />;
}

function ContactFormInner({ onReset }: { onReset: () => void }) {
  const [state, formAction, pending] = useActionState(sendMessage, initialState);
  // Record when the form appeared (used by the server's spam check).
  const startedAtRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (startedAtRef.current) startedAtRef.current.value = String(Date.now());
  }, []);

  if (state.status === "success") {
    return (
      <div className="self-start rounded-card border border-line bg-white p-8 text-center" role="status">
        <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" />
        <h2 className="mt-4 text-2xl font-bold">Message sent</h2>
        <p className="mt-2">Thank you. Our team will get back to you soon by email or phone.</p>
        <p className="mt-1 text-sm">Need an answer faster? Chat with us on WhatsApp.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a
            href={whatsappLink(site.whatsapp[0].number)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white hover:bg-ink-dark"
          >
            <WhatsAppIcon className="h-4 w-4 text-[#25D366]" /> WhatsApp us
          </a>
          <button
            type="button"
            onClick={onReset}
            className="rounded-full border border-ink/15 px-5 py-3 text-sm font-semibold text-ink hover:border-ink/40"
          >
            Send another message
          </button>
        </div>
      </div>
    );
  }

  const errors = state.status === "error" ? state.fieldErrors ?? {} : {};
  const values = state.status === "error" ? state.values ?? {} : {};
  const err = (f: ContactFields) => errors[f]?.[0];
  // Shared props for each input: styling and error wiring.
  const a = (f: ContactFields) => ({
    className: inputClass(err(f)),
    "aria-invalid": !!err(f),
    "aria-describedby": err(f) ? `${f}-error` : undefined,
  });

  return (
    <form action={formAction} noValidate className="grid gap-5 rounded-card border border-line bg-white p-6 sm:p-8">
      <div>
        <h2 className="text-2xl font-bold">Send us a message</h2>
        <p className="mt-1 text-sm">Fields marked * are required.</p>
      </div>

      {state.status === "error" && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
          {state.message}
        </p>
      )}

      {/* Spam traps: hidden from people, filled by bots */}
      <input ref={startedAtRef} type="hidden" name="started_at" defaultValue="" />
      <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden>
        <label>
          Leave this empty <input type="text" name="hp_contact_x9" tabIndex={-1} autoComplete="one-time-code" data-lpignore="true" data-1p-ignore />
        </label>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name *" name="name" error={err("name")}>
          <input id="name" name="name" type="text" autoComplete="name" required maxLength={120} defaultValue={values.name} {...a("name")} />
        </Field>
        <Field label="Email *" name="email" error={err("email")}>
          <input id="email" name="email" type="email" autoComplete="email" required maxLength={200} defaultValue={values.email} {...a("email")} />
        </Field>
        <Field label="Phone (with country code)" name="phone" error={err("phone")}>
          <input id="phone" name="phone" type="tel" autoComplete="tel" maxLength={30} placeholder="+233 ..." defaultValue={values.phone} {...a("phone")} />
        </Field>
        <Field label="Your current location" name="current_location" error={err("current_location")}>
          <input id="current_location" name="current_location" type="text" autoComplete="address-level2" maxLength={120} placeholder="e.g. Accra, Ghana" defaultValue={values.current_location} {...a("current_location")} />
        </Field>
        <Field label="Subject *" name="subject" error={err("subject")}>
          <select id="subject" name="subject" required defaultValue={values.subject ?? "study"} {...a("subject")}>
            {contactSubjects.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <fieldset className="grid gap-5 border-t border-line pt-5">
        <legend className="sr-only">Your study plans</legend>
        <div>
          <p className="font-display font-bold text-ink">Your study plans</p>
          <p className="text-sm">Optional, but it helps us give you a useful answer the first time.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Country you wish to study in" name="destination" error={err("destination")}>
            <select id="destination" name="destination" defaultValue={values.destination ?? ""} {...a("destination")}>
              <option value="">Not sure yet</option>
              {destinationOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Study level" name="study_level" error={err("study_level")}>
            <select id="study_level" name="study_level" defaultValue={values.study_level ?? ""} {...a("study_level")}>
              <option value="">Choose a level</option>
              {studyLevels.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Programme or course" name="program" error={err("program")}>
            <input id="program" name="program" type="text" maxLength={160} placeholder="e.g. MSc Data Science" defaultValue={values.program} {...a("program")} />
          </Field>
          <Field label="University of interest" name="university" error={err("university")}>
            <input id="university" name="university" type="text" maxLength={160} placeholder="If you have one in mind" defaultValue={values.university} {...a("university")} />
          </Field>
          <Field label="How do you plan to fund your studies?" name="funding" error={err("funding")}>
            <select id="funding" name="funding" defaultValue={values.funding ?? ""} {...a("funding")}>
              <option value="">Choose an option</option>
              {fundingOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </fieldset>

      <Field label="Your message or questions *" name="message" error={err("message")}>
        <textarea id="message" name="message" rows={5} required maxLength={4000} defaultValue={values.message} placeholder="Anything you would like to ask before we contact you?" {...a("message")} />
      </Field>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-sm text-xs">
          We only use your details to reply to you. See our{" "}
          <Link href="/privacy" className="underline hover:text-ink">
            privacy policy
          </Link>
          .
        </p>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3.5 font-semibold text-ink transition hover:bg-brand-dark disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {pending ? "Sending..." : "Send message"}
        </button>
      </div>
    </form>
  );
}

function Field({ label, name, error, children }: { label: string; name: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={name} className="text-sm font-semibold text-ink">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${name}-error`} className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

function inputClass(error?: string) {
  return `w-full rounded-lg border bg-white px-3.5 py-2.5 text-ink outline-none transition placeholder:text-body/50 focus:ring-2 ${
    error ? "border-red-400 focus:ring-red-200" : "border-line focus:border-brand focus:ring-brand/30"
  }`;
}
