import type { Tone } from "@/lib/labels";

// Application progress as students see it. The database statuses come from the original
// paid-application design; draft and submitted count as the first two steps.
export const stages = [
  { value: "documents_needed", label: "Upload documents", student: "Upload the documents on your checklist.", staff: "Waiting for documents" },
  { value: "under_review", label: "Documents review", student: "Your consultant is checking your documents.", staff: "Reviewing documents" },
  { value: "applied_to_school", label: "Applied to universities", student: "We have sent your applications to universities.", staff: "Applied to universities" },
  { value: "offer_received", label: "Offer received", student: "You have an offer. Your consultant will talk you through it.", staff: "Offer received" },
  { value: "visa_stage", label: "Visa", student: "We are preparing your visa application with you.", staff: "Visa stage" },
  { value: "completed", label: "Ready to travel", student: "Everything is done. Safe travels!", staff: "Completed" },
] as const;

export type StageValue = (typeof stages)[number]["value"] | "draft" | "submitted" | "withdrawn";

export const stageIndex = (status: string) => {
  if (status === "draft") return 0;
  if (status === "submitted") return 1;
  return stages.findIndex((s) => s.value === status);
};

export const stageLabel = (status: string) =>
  status === "withdrawn" ? "Withdrawn" : (stages[Math.max(0, stageIndex(status))]?.label ?? status);

export const stageTone = (status: string): Tone =>
  status === "withdrawn" ? "muted" : status === "completed" ? "good" : status === "documents_needed" || status === "draft" ? "new" : "active";

export const requestStatuses = {
  pending: { label: "To upload", tone: "new" },
  submitted: { label: "Waiting for review", tone: "active" },
  approved: { label: "Approved", tone: "good" },
  rejected: { label: "Needs a new upload", tone: "bad" },
} as const satisfies Record<string, { label: string; tone: Tone }>;

export type RequestStatus = keyof typeof requestStatuses;

export const ACCEPTED_FILES = ["application/pdf", "image/jpeg", "image/png"];
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

export const formatBytes = (n: number | null | undefined) =>
  !n ? "" : n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;
