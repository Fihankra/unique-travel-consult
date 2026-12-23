"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Info, Loader2 } from "lucide-react";
import { submitEligibility } from "@/app/(site)/eligibility/actions";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import {
  ageRanges, applyingFrom, budgets, contactMethods, contactTimes, destinationOptions, eligibilitySchema,
  englishScores, englishTests, grades, intakes, qualifications, scholarshipNeeds, stepFields, studyGaps,
  studyLevels, subjectAreas, visaRefusals, type EligibilityAnswers,
} from "@/lib/eligibility";
import { site, whatsappLink } from "@/lib/site";

type Option = { value: string; label: string };
type Errors = Partial<Record<keyof EligibilityAnswers, string>>;

const steps = [
  { title: "About you", minutes: 3 },
  { title: "Your education", minutes: 3 },
  { title: "English language", minutes: 2 },
  { title: "Your study plans", minutes: 2 },
  { title: "Funding and visas", minutes: 1 },
  { title: "Where should we reach you?", minutes: 1 },
];

const destinationValues: string[] = destinationOptions.map((d) => d.value);
const subjectValues: string[] = subjectAreas.map((o) => o.value);
const levelValues: string[] = studyLevels.map((o) => o.value);

export function EligibilityWizard() {
  const searchParams = useSearchParams();
  const [answers, setAnswers] = useState<EligibilityAnswers>(() => {
    // Links can pre-fill answers, e.g. /eligibility?destination=uk&subject=business&level=postgraduate
    const preset = searchParams.get("destination");
    const subject = searchParams.get("subject");
    const level = searchParams.get("level");
    return {
      destinations: preset && destinationValues.includes(preset) ? [preset] : [],
      open_to_suggestions: false,
      subject_areas: subject && subjectValues.includes(subject) ? [subject] : [],
      ...(level && levelValues.includes(level) ? { study_level: level } : {}),
      contact_times: [],
      consent: false as unknown as true,
    } as unknown as EligibilityAnswers;
  });
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [duplicate, setDuplicate] = useState("");
  const [done, setDone] = useState<{ notes: string[] } | null>(null);
  const [pending, startTransition] = useTransition();
  const [startedAt] = useState(() => Date.now());
  const honeypotRef = useRef<HTMLInputElement>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const set = <K extends keyof EligibilityAnswers>(key: K, value: EligibilityAnswers[K]) => {
    setAnswers((a) => ({ ...a, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  // Validate the whole form, but only report problems that belong to the given steps.
  const errorsFor = (stepIndexes: number[]): Errors => {
    const result = eligibilitySchema.safeParse(answers);
    if (result.success) return {};
    const fields = new Set(stepIndexes.flatMap((i) => stepFields[i]));
    const found: Errors = {};
    for (const issue of result.error.issues) {
      const key = issue.path[0] as keyof EligibilityAnswers;
      if (fields.has(key) && !found[key]) found[key] = issue.message;
    }
    return found;
  };

  const goTo = (next: number) => {
    setStep(next);
    setFormError("");
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const onNext = () => {
    const found = errorsFor([step]);
    setErrors(found);
    if (Object.keys(found).length === 0) goTo(step + 1);
  };

  const onSubmit = () => {
    const found = errorsFor([step]);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    startTransition(async () => {
      const res = await submitEligibility(answers, { trap: honeypotRef.current?.value, startedAt });
      if (res.status === "success") {
        setDone({ notes: res.notes });
        topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      if (res.status === "duplicate") {
        setDuplicate(res.message);
        return;
      }
      setFormError(res.message);
      if (res.fieldErrors) {
        const mapped: Errors = {};
        for (const [k, v] of Object.entries(res.fieldErrors)) mapped[k as keyof EligibilityAnswers] = v?.[0];
        setErrors(mapped);
        const firstBadStep = stepFields.findIndex((fields) => fields.some((f) => mapped[f]));
        if (firstBadStep >= 0 && firstBadStep !== step) setStep(firstBadStep);
      }
    });
  };

  if (done) return <ThankYou ref={topRef} name={answers.full_name} notes={done.notes} method={answers.contact_method} />;
  if (duplicate) return <AlreadySent message={duplicate} email={answers.email} />;

  const last = step === steps.length - 1;
  const scoreOptions = answers.english_test ? englishScores[answers.english_test] : undefined;

  return (
    <div ref={topRef} className="scroll-mt-24 rounded-card border border-line bg-white shadow-sm">
      {/* Progress */}
      <div className="border-b border-line px-6 pb-5 pt-6 sm:px-8">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-ink">
            Step {step + 1} of {steps.length}
          </span>
          <span>About {steps[step].minutes} {steps[step].minutes === 1 ? "minute" : "minutes"} left</span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={step + 1} aria-label="Progress">
          <div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
        </div>
        <h2 className="mt-5 text-2xl font-bold">{steps[step].title}</h2>
      </div>

      <div className="grid gap-8 px-6 py-7 sm:px-8">
        {step === 0 && (
          <>
            <Question title="How old are you?" error={errors.age_range}>
              <Choices options={ageRanges} value={answers.age_range} onChange={(v) => set("age_range", v)} columns={4} />
            </Question>
            <Question title="Which country are you applying from?" hint="Where you live now." error={errors.applying_from}>
              <Choices options={applyingFrom} value={answers.applying_from} onChange={(v) => set("applying_from", v)} />
            </Question>
          </>
        )}

        {step === 1 && (
          <>
            <Question title="What is your highest qualification?" error={errors.highest_qualification}>
              <Choices options={qualifications} value={answers.highest_qualification} onChange={(v) => set("highest_qualification", v)} />
            </Question>
            <Question title="What grade or class did you get?" hint="Your overall result for that qualification." error={errors.grade}>
              <Choices options={grades} value={answers.grade} onChange={(v) => set("grade", v)} />
            </Question>
            <Question title="Do you have any gaps in your studies?" hint="Years between finishing one qualification and starting the next." error={errors.study_gap}>
              <Choices options={studyGaps} value={answers.study_gap} onChange={(v) => set("study_gap", v)} columns={4} />
            </Question>
          </>
        )}

        {step === 2 && (
          <>
            <Question title="Do you have an English language result?" error={errors.english_test}>
              <Choices
                options={englishTests}
                value={answers.english_test}
                onChange={(v) => {
                  setAnswers((a) => ({ ...a, english_test: v, english_score: undefined }));
                  setErrors((e) => ({ ...e, english_test: undefined, english_score: undefined }));
                }}
              />
            </Question>
            {scoreOptions && (
              <Question
                title={answers.english_test === "wassce_english" ? "What was your WASSCE English grade?" : "What is your overall score?"}
                hint={answers.english_test === "wassce_english" ? "Most universities ask for C6 or better." : undefined}
                error={errors.english_score}
              >
                <Choices options={scoreOptions} value={answers.english_score} onChange={(v) => set("english_score", v)} columns={4} />
              </Question>
            )}
            {answers.english_test === "none_yet" && (
              <p className="flex gap-3 rounded-xl bg-brand-soft p-4 text-sm text-ink">
                <Info className="mt-0.5 h-4 w-4 shrink-0" /> That&apos;s fine. We will tell you which test, if any, your chosen universities need.
              </p>
            )}
          </>
        )}

        {step === 3 && (
          <>
            <Question title="What would you like to study?" hint="Choose up to 3." error={errors.subject_areas}>
              <MultiChoices options={subjectAreas} values={answers.subject_areas} max={3} onChange={(v) => set("subject_areas", v)} />
            </Question>
            <Question title="What level are you looking for?" error={errors.study_level}>
              <Choices options={studyLevels} value={answers.study_level} onChange={(v) => set("study_level", v)} />
            </Question>
            <Question title="Where would you like to study?" hint="Choose up to 3." error={errors.destinations}>
              <MultiChoices
                options={destinationOptions}
                values={answers.open_to_suggestions ? [] : answers.destinations}
                max={3}
                columns={4}
                onChange={(v) => {
                  setAnswers((a) => ({ ...a, destinations: v, open_to_suggestions: false }));
                  setErrors((e) => ({ ...e, destinations: undefined }));
                }}
              />
              <button
                type="button"
                onClick={() => {
                  setAnswers((a) => ({ ...a, open_to_suggestions: !a.open_to_suggestions, destinations: [] }));
                  setErrors((e) => ({ ...e, destinations: undefined }));
                }}
                aria-pressed={answers.open_to_suggestions}
                className={choiceClass(answers.open_to_suggestions) + " mt-3 w-full sm:w-auto"}
              >
                <Tick on={answers.open_to_suggestions} /> I&apos;m open to suggestions
              </button>
            </Question>
            <Question title="When would you like to start?" error={errors.preferred_intake}>
              <Choices options={intakes} value={answers.preferred_intake} onChange={(v) => set("preferred_intake", v)} columns={4} />
            </Question>
          </>
        )}

        {step === 4 && (
          <>
            <Question title="What is your yearly tuition budget?" hint="In US dollars, roughly. This helps us suggest universities you can afford." error={errors.budget}>
              <Choices options={budgets} value={answers.budget} onChange={(v) => set("budget", v)} />
            </Question>
            <Question title="Do you need a scholarship?" error={errors.scholarship}>
              <Choices options={scholarshipNeeds} value={answers.scholarship} onChange={(v) => set("scholarship", v)} />
            </Question>
            <Question title="Have you ever been refused a visa?" hint="For any country. This stays confidential." error={errors.visa_refusal}>
              <Choices options={visaRefusals} value={answers.visa_refusal} onChange={(v) => set("visa_refusal", v)} />
            </Question>
          </>
        )}

        {step === 5 && (
          <>
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField label="Full name" name="full_name" autoComplete="name" value={answers.full_name} error={errors.full_name} onChange={(v) => set("full_name", v)} />
              <TextField label="Email" name="email" type="email" autoComplete="email" value={answers.email} error={errors.email} onChange={(v) => set("email", v)} />
              <TextField label="Phone number" name="phone" type="tel" autoComplete="tel" placeholder="+233 ..." value={answers.phone} error={errors.phone} onChange={(v) => set("phone", v)} />
              <TextField label="WhatsApp number" optional name="whatsapp" type="tel" placeholder="If different from phone" value={answers.whatsapp} error={errors.whatsapp} onChange={(v) => set("whatsapp", v)} />
            </div>
            <Question title="How should we contact you?" error={errors.contact_method}>
              <Choices options={contactMethods} value={answers.contact_method} onChange={(v) => set("contact_method", v)} columns={4} />
            </Question>
            <Question title="Best times to reach you" hint="Optional. Your local time." error={errors.contact_times}>
              <MultiChoices options={contactTimes} values={answers.contact_times ?? []} max={3} onChange={(v) => set("contact_times", v)} />
            </Question>
            <div>
              <label className="flex cursor-pointer gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={!!answers.consent}
                  onChange={(e) => set("consent", e.target.checked as true)}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-ink)]"
                />
                <span>
                  I agree that {site.name} can store these answers and contact me about studying abroad. We never share your details.
                </span>
              </label>
              {errors.consent && <p className="mt-2 text-sm text-red-600">{errors.consent}</p>}
            </div>
            {/* Spam trap: hidden from people, filled by bots */}
            <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden>
              <label>
                Leave this empty <input ref={honeypotRef} type="text" name="hp_eligibility_x9" tabIndex={-1} autoComplete="one-time-code" data-lpignore="true" data-1p-ignore />
              </label>
            </div>
          </>
        )}

        {formError && (
          <p className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
            {formError}
          </p>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between gap-3 border-t border-line px-6 py-5 sm:px-8">
        {step > 0 ? (
          <button type="button" onClick={() => goTo(step - 1)} className="inline-flex items-center gap-2 rounded-full px-4 py-3 text-sm font-semibold text-ink hover:bg-surface">
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
        ) : (
          <span className="text-xs">Free · No obligation</span>
        )}
        {last ? (
          <button
            type="button"
            onClick={onSubmit}
            disabled={pending}
            className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3.5 font-semibold text-ink transition hover:bg-brand-dark disabled:opacity-60"
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {pending ? "Sending..." : "Check my eligibility"}
          </button>
        ) : (
          <button type="button" onClick={onNext} className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 font-semibold text-white transition hover:bg-ink-dark">
            Next <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

function Question({ title, hint, error, children }: { title: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="font-semibold text-ink">{title}</legend>
      {hint && <p className="mt-1 text-sm">{hint}</p>}
      <div className="mt-3">{children}</div>
      {error && (
        <p className="mt-2 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function choiceClass(selected: boolean) {
  return `flex items-center gap-2.5 rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
    selected ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-brand hover:bg-brand-soft"
  }`;
}

function Tick({ on }: { on: boolean }) {
  return (
    <span className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${on ? "border-brand bg-brand text-ink" : "border-ink/25"}`}>
      {on && <Check className="h-3 w-3" strokeWidth={3} />}
    </span>
  );
}

const gridCols = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "grid-cols-2 sm:grid-cols-4" } as const;

function Choices({ options, value, onChange, columns = 3 }: { options: readonly Option[]; value?: string; onChange: (v: string) => void; columns?: 2 | 3 | 4 }) {
  return (
    <div role="radiogroup" className={`grid gap-2.5 ${gridCols[columns]}`}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)} className={choiceClass(value === o.value)}>
          <Tick on={value === o.value} /> {o.label}
        </button>
      ))}
    </div>
  );
}

function MultiChoices({ options, values, onChange, max, columns = 3 }: { options: readonly Option[]; values: string[]; onChange: (v: string[]) => void; max: number; columns?: 2 | 3 | 4 }) {
  return (
    <div className={`grid gap-2.5 ${gridCols[columns]}`}>
      {options.map((o) => {
        const on = values.includes(o.value);
        const full = !on && values.length >= max;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            disabled={full}
            onClick={() => onChange(on ? values.filter((v) => v !== o.value) : [...values, o.value])}
            className={choiceClass(on) + (full ? " cursor-not-allowed opacity-40" : "")}
          >
            <Tick on={on} /> {o.label}
          </button>
        );
      })}
    </div>
  );
}

function TextField(props: {
  label: string; name: string; value?: string; error?: string; onChange: (v: string) => void;
  type?: string; autoComplete?: string; placeholder?: string; optional?: boolean;
}) {
  const id = `f-${props.name}`;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-ink">
        {props.label} {props.optional && <span className="font-normal text-body">(optional)</span>}
      </label>
      <input
        id={id}
        name={props.name}
        type={props.type ?? "text"}
        autoComplete={props.autoComplete}
        placeholder={props.placeholder}
        value={props.value ?? ""}
        onChange={(e) => props.onChange(e.target.value)}
        aria-invalid={!!props.error}
        className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-ink outline-none transition placeholder:text-body/50 focus:ring-2 ${
          props.error ? "border-red-400 focus:ring-red-200" : "border-line focus:border-brand focus:ring-brand/30"
        }`}
      />
      {props.error && <p className="text-sm text-red-600">{props.error}</p>}
    </div>
  );
}

function AlreadySent({ message, email }: { message: string; email?: string }) {
  return (
    <div className="rounded-card border border-brand bg-white p-8 shadow-sm sm:p-10" role="alert">
      <Info className="h-12 w-12 text-brand-dark" />
      <h2 className="mt-4 text-3xl font-extrabold">You&apos;ve already applied</h2>
      <p className="mt-3 text-lg">{message}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <a
          href={whatsappLink(site.whatsapp[0].number, `Hello, I already sent an eligibility check${email ? ` (${email})` : ""} and would like to update my answers.`)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 font-semibold text-white hover:bg-ink-dark"
        >
          <WhatsAppIcon className="h-5 w-5 text-[#25D366]" /> Update my answers on WhatsApp
        </a>
        <Link href="/login" className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-6 py-3.5 font-semibold text-ink hover:border-ink/40">
          Approved already? Student login
        </Link>
      </div>
    </div>
  );
}

function ThankYou({ ref, name, notes, method }: { ref: React.Ref<HTMLDivElement>; name?: string; notes: string[]; method?: string }) {
  const firstName = name?.trim().split(/\s+/)[0];
  const how = method === "email" ? "by email" : method === "call" ? "by phone" : method === "sms" ? "by SMS" : "on WhatsApp";
  return (
    <div ref={ref} className="scroll-mt-24 rounded-card border border-line bg-white p-8 shadow-sm sm:p-10" role="status">
      <CheckCircle2 className="h-12 w-12 text-green-600" />
      <h2 className="mt-4 text-3xl font-extrabold">Thank you{firstName ? `, ${firstName}` : ""}. We have your answers.</h2>
      <p className="mt-3 text-lg">A counsellor will review your details and contact you {how} with your next steps.</p>

      {notes.length > 0 && (
        <div className="mt-8 rounded-xl bg-surface p-5">
          <h3 className="font-bold">Things we will look at with you</h3>
          <ul className="mt-3 grid gap-2 text-sm">
            {notes.map((n) => (
              <li key={n} className="flex gap-2.5">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-dark" /> {n}
              </li>
            ))}
          </ul>
        </div>
      )}

      <h3 className="mt-8 font-bold">What happens next</h3>
      <ol className="mt-3 grid gap-3 sm:grid-cols-3">
        {[
          ["Review", "We check your answers and your best study options."],
          ["Advice", "We suggest countries, universities and courses that fit your grades and budget."],
          ["Apply", "When you are ready, we help you apply and prepare your documents."],
        ].map(([t, d], i) => (
          <li key={t} className="rounded-xl border border-line p-4">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-brand font-display text-sm font-extrabold text-ink">{i + 1}</span>
            <p className="mt-3 font-semibold text-ink">{t}</p>
            <p className="mt-1 text-sm">{d}</p>
          </li>
        ))}
      </ol>

      <div className="mt-8 flex flex-wrap gap-3">
        <a
          href={whatsappLink(site.whatsapp[0].number, "Hello, I just completed the eligibility check on your website.")}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 font-semibold text-white hover:bg-ink-dark"
        >
          <WhatsAppIcon className="h-5 w-5 text-[#25D366]" /> Chat with us now
        </a>
        <Link href="/requirements" className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-6 py-3.5 font-semibold text-ink hover:border-ink/40">
          See the documents you&apos;ll need
        </Link>
      </div>
    </div>
  );
}
