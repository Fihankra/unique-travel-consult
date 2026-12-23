import { z } from "zod";

// Question bank for the free eligibility check. Values are stored in `eligibility_checks`;
// labels are what students (and later the admin dashboard) see.
type Option = { value: string; label: string };
const opts = <T extends readonly Option[]>(o: T) => o;

export const ageRanges = opts([
  { value: "under_18", label: "Under 18" },
  { value: "18_21", label: "18–21" },
  { value: "22_25", label: "22–25" },
  { value: "26_30", label: "26–30" },
  { value: "31_35", label: "31–35" },
  { value: "36_40", label: "36–40" },
  { value: "over_40", label: "Over 40" },
] as const);

export const applyingFrom = opts([
  { value: "ghana", label: "Ghana" },
  { value: "nigeria", label: "Nigeria" },
  { value: "uk", label: "United Kingdom" },
  { value: "other_africa", label: "Another African country" },
  { value: "other", label: "Somewhere else" },
] as const);

export const qualifications = opts([
  { value: "wassce", label: "WASSCE / SSCE" },
  { value: "diploma", label: "Diploma / DBE" },
  { value: "hnd", label: "HND" },
  { value: "bachelors", label: "Bachelor's degree" },
  { value: "masters", label: "Master's degree" },
  { value: "other", label: "Other" },
] as const);

export const grades = opts([
  { value: "first", label: "First class / Distinction" },
  { value: "upper_second", label: "Second class upper / Credit" },
  { value: "lower_second", label: "Second class lower / Merit" },
  { value: "pass", label: "Third class / Pass" },
  { value: "not_completed", label: "Not completed yet" },
  { value: "unsure", label: "I'm not sure" },
] as const);

export const studyGaps = opts([
  { value: "none", label: "No gaps" },
  { value: "1_2", label: "1–2 years" },
  { value: "3_5", label: "3–5 years" },
  { value: "over_5", label: "More than 5 years" },
] as const);

export const englishTests = opts([
  { value: "ielts", label: "IELTS" },
  { value: "toefl", label: "TOEFL" },
  { value: "pte", label: "PTE Academic" },
  { value: "duolingo", label: "Duolingo English Test" },
  { value: "wassce_english", label: "WASSCE English only" },
  { value: "none_yet", label: "I don't have one yet" },
] as const);

export const englishScores: Record<string, readonly Option[]> = {
  ielts: ["Below 5.0", "5.0", "5.5", "6.0", "6.5", "7.0", "7.5+"].map((v) => ({ value: v, label: v })),
  toefl: ["Below 60", "60–78", "79–93", "94–101", "102–109", "110+"].map((v) => ({ value: v, label: v })),
  pte: ["Below 50", "50–58", "59–64", "65–72", "73+"].map((v) => ({ value: v, label: v })),
  duolingo: ["Below 95", "95–104", "105–114", "115–124", "125+"].map((v) => ({ value: v, label: v })),
  wassce_english: ["A1", "B2", "B3", "C4", "C5", "C6", "D7 or below"].map((v) => ({ value: v, label: v })),
};

export const subjectAreas = opts([
  { value: "business", label: "Business & Management" },
  { value: "computing", label: "Computing & IT" },
  { value: "engineering", label: "Engineering" },
  { value: "health", label: "Health & Nursing" },
  { value: "science", label: "Science" },
  { value: "law", label: "Law" },
  { value: "social_sciences", label: "Social Sciences" },
  { value: "education", label: "Education" },
  { value: "arts", label: "Arts & Design" },
  { value: "hospitality", label: "Hospitality & Tourism" },
  { value: "other", label: "Other" },
] as const);

export const studyLevels = opts([
  { value: "foundation", label: "Foundation year" },
  { value: "undergraduate", label: "Undergraduate (Bachelor's)" },
  { value: "top_up", label: "Top-up degree" },
  { value: "postgraduate", label: "Postgraduate (Master's)" },
  { value: "phd", label: "PhD / Research" },
] as const);

export const destinationOptions = opts([
  { value: "usa", label: "USA" },
  { value: "canada", label: "Canada" },
  { value: "australia", label: "Australia" },
  { value: "uk", label: "United Kingdom" },
  { value: "germany", label: "Germany" },
  { value: "ireland", label: "Ireland" },
  { value: "finland", label: "Finland" },
] as const);

export const intakes = opts([
  { value: "january", label: "January" },
  { value: "may", label: "May" },
  { value: "september", label: "September" },
  { value: "not_sure", label: "Not sure yet" },
] as const);

export const budgets = opts([
  { value: "under_10k", label: "Under $10,000" },
  { value: "10_15k", label: "$10,000 – $15,000" },
  { value: "15_20k", label: "$15,000 – $20,000" },
  { value: "20_30k", label: "$20,000 – $30,000" },
  { value: "over_30k", label: "Over $30,000" },
  { value: "not_sure", label: "Not sure yet" },
] as const);

export const scholarshipNeeds = opts([
  { value: "yes", label: "Yes, definitely" },
  { value: "helpful", label: "Helpful, but not essential" },
  { value: "no", label: "No, I can self-fund" },
] as const);

export const visaRefusals = opts([
  { value: "never", label: "No, never" },
  { value: "once", label: "Yes, once" },
  { value: "more", label: "Yes, more than once" },
] as const);

export const contactMethods = opts([
  { value: "whatsapp", label: "WhatsApp message" },
  { value: "call", label: "Phone call" },
  { value: "email", label: "Email" },
  { value: "sms", label: "SMS" },
] as const);

export const contactTimes = opts([
  { value: "morning", label: "Morning (8am – 12pm)" },
  { value: "afternoon", label: "Afternoon (12pm – 5pm)" },
  { value: "evening", label: "Evening (5pm – 9pm)" },
] as const);

const oneOf = (list: readonly Option[], message: string) =>
  z.enum(list.map((o) => o.value) as [string, ...string[]], { error: message });

export const eligibilitySchema = z
  .object({
    age_range: oneOf(ageRanges, "Please choose your age range."),
    applying_from: oneOf(applyingFrom, "Please choose where you are applying from."),
    highest_qualification: oneOf(qualifications, "Please choose your highest qualification."),
    grade: oneOf(grades, "Please choose your grade."),
    study_gap: oneOf(studyGaps, "Please tell us about any study gaps."),
    english_test: oneOf(englishTests, "Please choose an option."),
    english_score: z.string().optional(),
    subject_areas: z.array(oneOf(subjectAreas, "Invalid subject.")).min(1, { error: "Choose at least one subject." }).max(3, { error: "Choose up to 3 subjects." }),
    study_level: oneOf(studyLevels, "Please choose a study level."),
    destinations: z.array(oneOf(destinationOptions, "Invalid destination.")).max(3, { error: "Choose up to 3 destinations." }),
    open_to_suggestions: z.boolean(),
    preferred_intake: oneOf(intakes, "Please choose an intake."),
    budget: oneOf(budgets, "Please choose a budget."),
    scholarship: oneOf(scholarshipNeeds, "Please choose an option."),
    visa_refusal: oneOf(visaRefusals, "Please choose an option."),
    full_name: z.string().trim().min(2, { error: "Please enter your full name." }).max(120),
    email: z.email({ error: "Please enter a valid email address." }).trim().max(200),
    phone: z.string().trim().min(7, { error: "Please enter your phone number." }).max(30).regex(/^[+()\d\s-]+$/, { error: "Use digits, spaces and + only." }),
    whatsapp: z.string().trim().max(30).regex(/^[+()\d\s-]*$/, { error: "Use digits, spaces and + only." }).optional(),
    contact_method: oneOf(contactMethods, "Please choose how we should contact you."),
    contact_times: z.array(oneOf(contactTimes, "Invalid time.")).max(3),
    consent: z.literal(true, { error: "Please agree so we can contact you." }),
  })
  .superRefine((d, ctx) => {
    if (d.english_test !== "none_yet") {
      const allowed = englishScores[d.english_test]?.map((o) => o.value) ?? [];
      if (!d.english_score || !allowed.includes(d.english_score)) {
        ctx.addIssue({ code: "custom", path: ["english_score"], message: "Please choose your score." });
      }
    }
    if (!d.open_to_suggestions && d.destinations.length === 0) {
      ctx.addIssue({ code: "custom", path: ["destinations"], message: "Choose a destination, or select “Open to suggestions”." });
    }
  });

export type EligibilityAnswers = z.input<typeof eligibilitySchema>;

// Fields checked on each step (used to block "Next" until the step is complete).
export const stepFields: (keyof EligibilityAnswers)[][] = [
  ["age_range", "applying_from"],
  ["highest_qualification", "grade", "study_gap"],
  ["english_test", "english_score"],
  ["subject_areas", "study_level", "destinations", "preferred_intake"],
  ["budget", "scholarship", "visa_refusal"],
  ["full_name", "email", "phone", "whatsapp", "contact_method", "contact_times", "consent"],
];

export type EligibilityResult =
  | { status: "success"; notes: string[] }
  | { status: "error"; message: string; fieldErrors?: Record<string, string[]> }
  | { status: "duplicate"; message: string };

const WEAK_ENGLISH = new Set(["Below 5.0", "5.0", "5.5", "Below 60", "Below 50", "Below 95", "D7 or below"]);

// Friendly, non-binding notes shown on the thank-you screen.
export function reviewNotes(d: z.output<typeof eligibilitySchema>): string[] {
  const notes: string[] = [];
  if (d.english_test === "none_yet") notes.push("Many universities accept a strong WASSCE English grade; others ask for IELTS or similar. We will tell you which applies to you.");
  else if (d.english_score && WEAK_ENGLISH.has(d.english_score)) notes.push("Your English score may be below some universities' minimum. We will look at options such as pre-sessional English courses.");
  if (d.study_gap === "3_5" || d.study_gap === "over_5") notes.push("Study gaps are common. We will help you explain yours clearly in your application and visa interview.");
  if (d.visa_refusal !== "never") notes.push("A previous visa refusal does not rule you out. We will review it with you before applying.");
  if (d.scholarship === "yes") notes.push("We will include universities that offer scholarships for international students.");
  return notes;
}
