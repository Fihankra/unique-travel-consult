import { BadgeCheck, ExternalLink } from "lucide-react";
import type { Credential } from "@/lib/content";
import { formatDate } from "@/lib/format";

const fmt = formatDate;

export function CredentialList({ credentials }: { credentials: Credential[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {credentials.map((c) => (
        <li key={c.id} className="flex gap-4 rounded-card border border-line bg-white p-5">
          <BadgeCheck className="mt-0.5 h-6 w-6 shrink-0 text-brand-dark" />
          <div className="min-w-0">
            <p className="font-display font-bold text-ink">{c.title}</p>
            {c.issuer && <p className="text-sm">Issued by {c.issuer}</p>}
            <dl className="mt-2 grid gap-0.5 text-sm">
              {c.number && (
                <div className="flex gap-1.5">
                  <dt>Number:</dt>
                  <dd className="font-medium text-ink [overflow-wrap:anywhere]">{c.number}</dd>
                </div>
              )}
              {c.issuedOn && (
                <div className="flex gap-1.5">
                  <dt>Issued:</dt>
                  <dd className="text-ink">{fmt(c.issuedOn)}</dd>
                </div>
              )}
              {c.expiresOn && (
                <div className="flex gap-1.5">
                  <dt>Valid until:</dt>
                  <dd className="text-ink">{fmt(c.expiresOn)}</dd>
                </div>
              )}
            </dl>
            {c.file && (
              <a href={c.file} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4">
                View document <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
