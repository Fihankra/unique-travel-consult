import type { Metadata } from "next";
import { Suspense } from "react";
import { Handshake } from "lucide-react";
import { ActionForm } from "@/components/admin/action-form";
import { ImageField } from "@/components/admin/image-field";
import { StatusBadge } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { savePartner } from "../actions";
import {
  AddButton,
  field,
  FormFooter,
  labelClass,
  List,
  optionalTag,
  PublishedBox,
  Row,
  RowTools,
  SectionIntro,
  Thumb,
} from "../ui";

export const metadata: Metadata = { title: "Partners" };

type Partner = {
  id: string;
  name: string;
  type: "company" | "platform";
  logo_path: string | null;
  website: string | null;
  description: string | null;
  published: boolean;
};

export default function PartnersPage() {
  return (
    <Suspense
      fallback={<p className="py-20 text-center text-sm">Loading partners…</p>}
    >
      <Partners />
    </Suspense>
  );
}

async function Partners() {
  await requirePermission("content.manage", "/admin/content/partners");
  const supabase = await createClient();
  const { data } = await supabase
    .from("partners")
    .select("id, name, type, logo_path, website, description, published")
    .order("sort_order")
    .order("created_at");
  const list = (data ?? []) as Partner[];

  return (
    <div className="grid gap-6">
      <SectionIntro
        title="Partners"
        intro="Companies and application platforms we work with, shown on the About page."
      >
        <AddButton label="Add partner" title="Add a partner">
          <PartnerForm />
        </AddButton>
      </SectionIntro>
      <List empty="No partners yet. Add the first one.">
        {list.map((p, i) => (
          <Row key={p.id} published={p.published}>
            <Thumb path={p.logo_path} icon={Handshake} contain />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink">{p.name}</p>
              <p className="truncate text-sm">
                {[
                  p.type === "platform" ? "Platform" : "Company",
                  p.website?.replace(/^https?:\/\/(www\.)?/, ""),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            {!p.published && <StatusBadge tone="muted">Hidden</StatusBadge>}
            <RowTools
              kind="partner"
              id={p.id}
              name={p.name}
              published={p.published}
              first={i === 0}
              last={i === list.length - 1}
              edit={<PartnerForm partner={p} />}
            />
          </Row>
        ))}
      </List>
    </div>
  );
}

function PartnerForm({ partner }: { partner?: Partner }) {
  return (
    <ActionForm action={savePartner} closeOnSuccess className="grid gap-4">
      {partner && <input type="hidden" name="id" value={partner.id} />}
      <label className={labelClass}>
        Name
        <input
          name="name"
          required
          maxLength={120}
          defaultValue={partner?.name}
          className={field}
        />
      </label>
      <label className={labelClass}>
        Type
        <select
          name="type"
          defaultValue={partner?.type ?? "company"}
          className={field}
        >
          <option value="company">Company</option>
          <option value="platform">Application platform</option>
        </select>
      </label>
      <label className={labelClass}>
        <span>Website {optionalTag}</span>
        <input
          name="website"
          type="text"
          inputMode="url"
          maxLength={300}
          defaultValue={partner?.website ?? ""}
          placeholder="https://"
          className={field}
        />
      </label>
      <label className={labelClass}>
        <span>Short description {optionalTag}</span>
        <textarea
          name="description"
          rows={2}
          maxLength={400}
          defaultValue={partner?.description ?? ""}
          className={field}
        />
      </label>
      <ImageField
        name="logo_path"
        folder="partners"
        label="Logo"
        shape="square"
        hint="A PNG with a transparent background looks best."
        defaultPath={partner?.logo_path}
      />
      <PublishedBox defaultChecked={partner?.published ?? true} />
      <FormFooter saveLabel={partner ? "Save changes" : "Add partner"} />
    </ActionForm>
  );
}
