import { contactSubjects, fundingOptions } from "@/lib/contact";
import {
  ageRanges,
  applyingFrom,
  budgets,
  contactMethods,
  contactTimes,
  destinationOptions,
  englishTests,
  grades,
  intakes,
  qualifications,
  scholarshipNeeds,
  studyGaps,
  studyLevels,
  subjectAreas,
  visaRefusals,
} from "@/lib/eligibility";

type Option = { readonly value: string; readonly label: string };

// Turn stored values into the words students saw.
export const label = (list: readonly Option[], value: string | null | undefined) =>
  value ? (list.find((o) => o.value === value)?.label ?? value) : null;
export const labels = (list: readonly Option[], values: readonly string[] | null | undefined) =>
  (values ?? []).map((v) => label(list, v) ?? v);

export const options = {
  ageRanges,
  applyingFrom,
  budgets,
  contactMethods,
  contactTimes,
  destinationOptions,
  englishTests,
  grades,
  intakes,
  qualifications,
  scholarshipNeeds,
  studyGaps,
  studyLevels,
  subjectAreas,
  visaRefusals,
  contactSubjects,
  fundingOptions,
};

export type Tone = "new" | "active" | "good" | "muted" | "bad";

export const leadStatuses = [
  { value: "new", label: "New", tone: "new" },
  { value: "contacted", label: "Contacted", tone: "active" },
  { value: "converted", label: "Converted", tone: "good" },
  { value: "not_eligible", label: "Not eligible", tone: "bad" },
  { value: "closed", label: "Closed", tone: "muted" },
] as const satisfies readonly { value: string; label: string; tone: Tone }[];

export const inquiryStatuses = [
  { value: "new", label: "New", tone: "new" },
  { value: "in_progress", label: "In progress", tone: "active" },
  { value: "resolved", label: "Resolved", tone: "good" },
] as const satisfies readonly { value: string; label: string; tone: Tone }[];

export const flagFor = (slug: string) =>
  ({ usa: "🇺🇸", canada: "🇨🇦", australia: "🇦🇺", uk: "🇬🇧", germany: "🇩🇪", ireland: "🇮🇪", finland: "🇫🇮" })[slug] ?? "";

// A WhatsApp link only when the number includes a country code.
// International digits for WhatsApp, or null. Numbers with a country code (+ or 00) are used as
// they are. Local numbers are read as Ghanaian (0XX XXX XXXX, 10 digits) or UK mobiles
// (07XXX XXXXXX, 11 digits), the two places most students write from.
export function whatsappDigits(phone: string | null | undefined) {
  if (!phone) return null;
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+") || digits.startsWith("00")) {
    const intl = digits.replace(/^00/, "");
    return intl.length >= 10 ? intl : null;
  }
  if (/^0[235]\d{8}$/.test(digits)) return `233${digits.slice(1)}`;
  if (/^07\d{9}$/.test(digits)) return `44${digits.slice(1)}`;
  return null;
}

export function whatsappFor(phone: string | null | undefined) {
  const d = whatsappDigits(phone);
  return d ? `https://wa.me/${d}` : null;
}

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });

export function timeAgo(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Europe/London" });
}
