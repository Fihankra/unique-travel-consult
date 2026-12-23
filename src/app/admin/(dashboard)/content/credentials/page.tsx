import type { Metadata } from "next";
import { Suspense } from "react";
import { Award } from "lucide-react";
import { ActionForm } from "@/components/admin/action-form";
import { ImageField } from "@/components/admin/image-field";
import { StatusBadge } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { saveCredential } from "../actions";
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

export const metadata: Metadata = { title: "Credentials" };

type Credential = {
  id: string;
  title: string;
  issuer: string | null;
  number: string | null;
  issued_on: string | null;
  expires_on: string | null;
  file_path: string | null;
  published: boolean;
};

export default function CredentialsPage() {
  return (
    <Suspense
      fallback={
        <p className="py-20 text-center text-sm">Loading credentials…</p>
      }
    >
      <Credentials />
    </Suspense>
  );
}

async function Credentials() {
  await requirePermission("content.manage", "/admin/content/credentials");
  const supabase = await createClient();
  const { data } = await supabase
    .from("credentials")
    .select(
      "id, title, issuer, number, issued_on, expires_on, file_path, published",
    )
    .order("sort_order")
    .order("created_at");
  const list = (data ?? []) as Credential[];
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="grid gap-6">
      <SectionIntro
        title="Credentials"
        intro="Business registration, licences and certificates that show students they can trust us. Shown on the About page."
      >
        <AddButton label="Add credential" title="Add a credential">
          <CredentialForm />
        </AddButton>
      </SectionIntro>
      <List empty="No credentials yet. Add your business registration or licences.">
        {list.map((c, i) => (
          <Row key={c.id} published={c.published}>
            <Thumb path={c.file_path} icon={Award} contain />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink">{c.title}</p>
              <p className="truncate text-sm">
                {[
                  c.issuer,
                  c.number && `No. ${c.number}`,
                  c.issued_on && `Issued ${formatDate(c.issued_on)}`,
                ]
                  .filter(Boolean)
                  .join(" · ") || "No details yet"}
              </p>
            </div>
            {c.expires_on && c.expires_on < today && (
              <StatusBadge tone="bad">Expired</StatusBadge>
            )}
            {!c.published && <StatusBadge tone="muted">Hidden</StatusBadge>}
            <RowTools
              kind="credential"
              id={c.id}
              name={c.title}
              published={c.published}
              first={i === 0}
              last={i === list.length - 1}
              edit={<CredentialForm credential={c} />}
            />
          </Row>
        ))}
      </List>
    </div>
  );
}

function CredentialForm({ credential }: { credential?: Credential }) {
  return (
    <ActionForm action={saveCredential} closeOnSuccess className="grid gap-4">
      {credential && <input type="hidden" name="id" value={credential.id} />}
      <label className={labelClass}>
        Title
        <input
          name="title"
          required
          maxLength={140}
          defaultValue={credential?.title}
          placeholder="e.g. Certificate of incorporation"
          className={field}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          <span>Issued by {optionalTag}</span>
          <input
            name="issuer"
            maxLength={140}
            defaultValue={credential?.issuer ?? ""}
            placeholder="e.g. Companies House"
            className={field}
          />
        </label>
        <label className={labelClass}>
          <span>Number {optionalTag}</span>
          <input
            name="number"
            maxLength={80}
            defaultValue={credential?.number ?? ""}
            className={field}
          />
        </label>
        <label className={labelClass}>
          <span>Issued on {optionalTag}</span>
          <input
            name="issued_on"
            type="date"
            defaultValue={credential?.issued_on ?? ""}
            className={field}
          />
        </label>
        <label className={labelClass}>
          <span>Expires on {optionalTag}</span>
          <input
            name="expires_on"
            type="date"
            defaultValue={credential?.expires_on ?? ""}
            className={field}
          />
        </label>
      </div>
      <ImageField
        name="file_path"
        folder="credentials"
        label="Certificate"
        shape="square"
        allowPdf
        hint="A photo, scan or PDF. Visitors can open it from the About page."
        defaultPath={credential?.file_path}
      />
      <PublishedBox defaultChecked={credential?.published ?? true} />
      <FormFooter saveLabel={credential ? "Save changes" : "Add credential"} />
    </ActionForm>
  );
}
