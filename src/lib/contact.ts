import { z } from "zod";

export const contactSubjects = [
  { value: "general", label: "General question" },
  { value: "eligibility", label: "Am I eligible?" },
  { value: "application", label: "My application" },
  { value: "payment", label: "Payment" },
  { value: "other", label: "Something else" },
] as const;

const subjectValues = contactSubjects.map((s) => s.value) as [string, ...string[]];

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
  subject: z.enum(subjectValues, { error: "Please choose a subject." }),
  message: z
    .string()
    .trim()
    .min(10, { error: "Please tell us a little more (at least 10 characters)." })
    .max(4000, { error: "Please keep your message under 4,000 characters." }),
});

export type ContactFields = "name" | "email" | "phone" | "subject" | "message";

export type ContactState =
  | { status: "idle" }
  | { status: "success" }
  | {
      status: "error";
      message: string;
      fieldErrors?: Partial<Record<ContactFields, string[]>>;
      values?: Partial<Record<ContactFields, string>>;
    };
