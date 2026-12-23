// UK lines for calls (WhatsApp stays on the numbers in `site.whatsapp`). Add `name` to show who answers.
type PhoneLine = { display: string; number: string; name?: string };
const phoneLines: PhoneLine[] = [
  { name: "Peter", display: "+44 7456 655645", number: "+447456655645" },
  { display: "+44 7346 483877", number: "+447346483877" },
  { display: "+44 7827 244742", number: "+447827244742" },
  { display: "+44 7392 625361", number: "+447392625361" },
  { display: "+44 7748 888575", number: "+447748888575" },
];

export const site = {
  name: "Unique Travel Consult",
  shortName: "Unique Travel",
  tagline: "Study in the USA, UK, Canada, Australia, Germany, Ireland and Finland",
  description:
    "Unique Travel Consult helps students apply to universities in the USA, UK, Canada, Australia, Germany, Ireland and Finland, from choosing a school to getting a visa.",
  email: "uniquetravelconsult25@gmail.com",
  whatsapp: [
    { label: "UK", display: "+44 7501 781029", number: "447501781029" },
    { label: "Ghana", display: "+233 54 425 4471", number: "233544254471" },
  ],
  phones: phoneLines,
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
} as const;

export function whatsappLink(number: string, message = "Hello Unique Travel Consult, I would like to study abroad.") {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export const requirements = [
  {
    key: "academic_certificate",
    title: "Academic certificates",
    detail: "Degree, DBE or WASSCE. Your WASSCE English grade must be C6 or better.",
  },
  {
    key: "recommendation_lecturer",
    title: "Recommendation letter from a lecturer",
    detail: "One letter from a lecturer who taught you.",
  },
  {
    key: "recommendation_employer",
    title: "Recommendation letter from an employer",
    detail: "One letter from a current or past employer.",
  },
  { key: "passport", title: "Passport", detail: "The page with your photo and details, valid for at least 6 months." },
  { key: "transcript", title: "Academic transcripts", detail: "Official transcripts from your school or university." },
  { key: "cv", title: "CV", detail: "An up-to-date CV covering education and work experience." },
  {
    key: "personal_statement",
    title: "Personal statement",
    detail: "Why you want to study this course abroad. We will guide you through writing it.",
  },
  { key: "proof_of_funds", title: "Proof of funds", detail: "A recent bank statement showing you can cover fees and living costs." },
] as const;

export type DocumentType = (typeof requirements)[number]["key"];

export const steps = [
  { title: "Free consultation", detail: "Tell us your goals, budget and background. We advise on the best country and course." },
  { title: "Choose your school", detail: "We shortlist universities that match your grades and plans." },
  { title: "Apply online", detail: "Fill in one application and upload your documents. We handle the school applications." },
  { title: "Get your offer", detail: "We follow up with schools and help you accept the right offer." },
  { title: "Visa and travel", detail: "We guide you through the student visa and getting ready to fly." },
] as const;
