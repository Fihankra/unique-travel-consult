import { z } from "zod";
import { destinationOptions, studyLevels } from "@/lib/eligibility";

export const contactSubjects = [
  { value: "study", label: "I want to study abroad" },
  { value: "eligibility", label: "Am I eligible?" },
  { value: "application", label: "My application" },
  { value: "payment", label: "Payment" },
  { value: "general", label: "General question" },
  { value: "other", label: "Something else" },
] as const;

export const fundingOptions = [
  { value: "self", label: "Self-funded / savings" },
  { value: "family", label: "Family support" },
  { value: "sponsor", label: "Sponsor or employer" },
  { value: "loan", label: "Student loan" },
  { value: "scholarship", label: "Hoping for a scholarship" },
  { value: "not_sure", label: "Not sure yet" },
] as const;

export { destinationOptions, studyLevels };

const values = <T extends readonly { value: string }[]>(list: T) => list.map((o) => o.value) as [string, ...string[]];

// Optional select: "" means "not chosen".
const optionalChoice = (list: readonly { value: string }[], message: string) =>
  z
    .union([z.literal(""), z.enum(values(list), { error: message })])
    .optional()
    .transform((v) => v || undefined);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: `Please keep this under ${max} characters.` })
    .optional()
    .transform((v) => v || undefined);

export const contactSchema = z.object({
  name: z.string().trim().min(2, { error: "Please enter your name." }).max(120, { error: "That name is too long." }),
  email: z.email({ error: "Please enter a valid email address." }).trim().max(200),
  phone: z
    .string()
    .trim()
    .max(30, { error: "That number is too long." })
    .regex(/^[+()\d\s-]*$/, { error: "Use digits, spaces and + only." })
    .optional()
    .transform((v) => v || undefined),
  subject: z.enum(values(contactSubjects), { error: "Please choose a subject." }),
  current_location: optionalText(120),
  destination: optionalChoice(destinationOptions, "Please choose a destination."),
  study_level: optionalChoice(studyLevels, "Please choose a study level."),
  program: optionalText(160),
  university: optionalText(160),
  funding: optionalChoice(fundingOptions, "Please choose an option."),
  message: z
    .string()
    .trim()
    .min(10, { error: "Please tell us a little more (at least 10 characters)." })
    .max(4000, { error: "Please keep your message under 4,000 characters." }),
});

export const contactFields = [
  "name",
  "email",
  "phone",
  "subject",
  "current_location",
  "destination",
  "study_level",
  "program",
  "university",
  "funding",
  "message",
] as const;

export type ContactFields = (typeof contactFields)[number];

export type ContactState =
  | { status: "idle" }
  | { status: "success" }
  | {
      status: "error";
      message: string;
      fieldErrors?: Partial<Record<ContactFields, string[]>>;
      values?: Partial<Record<ContactFields, string>>;
    };
