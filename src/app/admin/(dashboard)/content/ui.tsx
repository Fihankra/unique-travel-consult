import Image from "next/image";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { ActionForm } from "@/components/admin/action-form";
import { Modal } from "@/components/admin/modal";
import { SubmitButton } from "@/components/admin/submit-button";
import { inputClass } from "@/components/admin/ui";
import { assetUrl } from "@/lib/supabase/public";
import { deleteItem, moveItem, togglePublished } from "./actions";

export type ContentKind =
  "school" | "partner" | "credential" | "testimonial" | "post" | "program";

export const primary =
  "inline-flex items-center justify-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-dark";
export const iconBtn =
  "grid h-8 w-8 place-items-center rounded-lg text-body hover:bg-surface hover:text-ink disabled:opacity-30";
export const field = `${inputClass} w-full min-w-0`;
export const labelClass = "grid gap-1 text-sm font-semibold text-ink";
export const optionalTag = (
  <span className="font-normal text-body">(optional)</span>
);

export function SectionIntro({
  title,
  intro,
  children,
}: {
  title: string;
  intro: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="font-display text-xl font-bold text-ink">{title}</h2>
        <p className="mt-1 max-w-2xl text-sm">{intro}</p>
      </div>
      {children}
    </div>
  );
}

// "Add" button that opens the form in a dialog.
export function AddButton({
  label,
  title,
  wide,
  children,
}: {
  label: string;
  title: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Modal
      title={title}
      wide={wide}
      triggerClassName={primary}
      trigger={
        <>
          <Plus className="h-4 w-4" /> {label}
        </>
      }
    >
      {children}
    </Modal>
  );
}

export function PublishedBox({
  defaultChecked = true,
  children = "Show on the website",
}: {
  defaultChecked?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-ink">
      <input
        type="checkbox"
        name="published"
        defaultChecked={defaultChecked}
        className="h-4 w-4 accent-[#012562]"
      />{" "}
      {children}
    </label>
  );
}

export function FormFooter({ saveLabel }: { saveLabel: string }) {
  return (
    <div className="flex justify-end">
      <SubmitButton className={primary}>{saveLabel}</SubmitButton>
    </div>
  );
}

// Small picture (or icon) at the start of a row.
export function Thumb({
  path,
  icon: Icon,
  round = false,
  contain = false,
}: {
  path?: string | null;
  icon: LucideIcon;
  round?: boolean;
  contain?: boolean;
}) {
  const src = assetUrl(path);
  const shape = round ? "rounded-full" : "rounded-lg";
  return (
    <span
      className={`relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden border border-line bg-surface ${shape}`}
    >
      {src && !src.toLowerCase().endsWith(".pdf") ? (
        <Image
          src={src}
          alt=""
          fill
          sizes="48px"
          className={contain ? "object-contain p-1" : "object-cover"}
        />
      ) : (
        <Icon className="h-5 w-5 text-body" aria-hidden />
      )}
    </span>
  );
}

// Show/hide, move, edit and delete for one row.
export function RowTools({
  kind,
  id,
  name,
  published,
  first,
  last,
  sortable = true,
  edit,
  wide,
}: {
  kind: ContentKind;
  id: string;
  name: string;
  published: boolean;
  first?: boolean;
  last?: boolean;
  sortable?: boolean;
  edit?: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="ml-auto flex shrink-0 items-center gap-1">
      {sortable && (
        <>
          <ActionForm action={moveItem}>
            <input type="hidden" name="kind" value={kind} />
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="dir" value="up" />
            <SubmitButton
              className={iconBtn}
              disabled={first}
              aria-label={`Move ${name} up`}
              title="Move up"
            >
              <ArrowUp className="h-4 w-4" />
            </SubmitButton>
          </ActionForm>
          <ActionForm action={moveItem}>
            <input type="hidden" name="kind" value={kind} />
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="dir" value="down" />
            <SubmitButton
              className={iconBtn}
              disabled={last}
              aria-label={`Move ${name} down`}
              title="Move down"
            >
              <ArrowDown className="h-4 w-4" />
            </SubmitButton>
          </ActionForm>
        </>
      )}
      <ActionForm action={togglePublished}>
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="id" value={id} />
        <SubmitButton
          className={iconBtn}
          aria-label={published ? `Hide ${name}` : `Show ${name}`}
          title={published ? "Hide from the website" : "Show on the website"}
        >
          {published ? (
            <Eye className="h-4 w-4" />
          ) : (
            <EyeOff className="h-4 w-4" />
          )}
        </SubmitButton>
      </ActionForm>
      {edit && (
        <Modal
          title={`Edit ${name}`}
          wide={wide}
          triggerLabel={`Edit ${name}`}
          triggerClassName={iconBtn}
          trigger={<Pencil className="h-4 w-4" />}
        >
          {edit}
        </Modal>
      )}
      <DeleteButton kind={kind} id={id} name={name} />
    </div>
  );
}

export function DeleteButton({
  kind,
  id,
  name,
  then,
  className,
}: {
  kind: ContentKind;
  id: string;
  name: string;
  then?: "list";
  className?: string;
}) {
  return (
    <ActionForm
      action={deleteItem}
      confirm={`Delete “${name}”? This can't be undone.`}
    >
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      {then && <input type="hidden" name="then" value={then} />}
      {className ? (
        <SubmitButton className={className}>
          <Trash2 className="h-4 w-4" /> Delete
        </SubmitButton>
      ) : (
        <SubmitButton
          className={`${iconBtn} hover:text-red-700`}
          aria-label={`Delete ${name}`}
          title="Delete"
        >
          <Trash2 className="h-4 w-4" />
        </SubmitButton>
      )}
    </ActionForm>
  );
}

export function List({
  children,
  empty,
}: {
  children: React.ReactNode[];
  empty: string;
}) {
  return (
    <div className="overflow-hidden rounded-card border border-line bg-white">
      <ul className="divide-y divide-line">
        {children}
        {children.length === 0 && (
          <li className="px-4 py-12 text-center text-sm">{empty}</li>
        )}
      </ul>
    </div>
  );
}

export function Row({
  published,
  children,
}: {
  published: boolean;
  children: React.ReactNode;
}) {
  return (
    <li
      className={`flex flex-wrap items-center gap-3 px-4 py-3 max-sm:[&>div:nth-child(2)]:basis-[calc(100%-3.75rem)] sm:flex-nowrap ${published ? "" : "bg-surface/60"}`}
    >
      {children}
    </li>
  );
}
