"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { inquiryStatuses, leadStatuses } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";

const kind = z.enum(["lead", "message"]);
const id = z.uuid();
const table = { lead: "eligibility_checks", message: "inquiries" } as const;
const statusValues = {
  lead: leadStatuses.map((s) => s.value) as string[],
  message: inquiryStatuses.map((s) => s.value) as string[],
};

export async function setStatus(formData: FormData) {
  await requireStaff();
  const k = kind.parse(formData.get("kind"));
  const recordId = id.parse(formData.get("id"));
  const status = String(formData.get("status"));
  if (!statusValues[k].includes(status)) throw new Error("Unknown status");
  const supabase = await createClient();
  const { error } = await supabase.from(table[k]).update({ status }).eq("id", recordId);
  if (error) throw new Error("Could not update the status. Please try again.");
  refresh();
}

export async function setAssignee(formData: FormData) {
  const staff = await requireStaff();
  const k = kind.parse(formData.get("kind"));
  const recordId = id.parse(formData.get("id"));
  const assign = formData.get("assign") === "me";
  const supabase = await createClient();
  const { error } = await supabase.from(table[k]).update({ assigned_to: assign ? staff.id : null }).eq("id", recordId);
  if (error) throw new Error("Could not update who is handling this. Please try again.");
  refresh();
}

export async function addNote(formData: FormData) {
  const staff = await requireStaff();
  const k = kind.parse(formData.get("kind"));
  const recordId = id.parse(formData.get("id"));
  const body = z.string().trim().min(1).max(4000).safeParse(formData.get("body"));
  if (!body.success) return;
  const supabase = await createClient();
  const { error } = await supabase.from("notes").insert({
    author_id: staff.id,
    body: body.data,
    ...(k === "lead" ? { eligibility_check_id: recordId } : { inquiry_id: recordId }),
  });
  if (error) throw new Error("Could not save the note. Please try again.");
  refresh();
}
