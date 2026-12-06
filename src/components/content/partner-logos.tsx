import Image from "next/image";
import type { Partner } from "@/lib/content";

export function PartnerLogos({ partners }: { partners: Partner[] }) {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {partners.map((p) => {
        const inner = (
          <>
            {p.logo ? (
              <Image src={p.logo} alt={p.name} width={200} height={80} className="h-14 w-auto max-w-full object-contain" />
            ) : (
              <span className="font-display text-lg font-bold text-ink">{p.name}</span>
            )}
            {p.logo && <span className="mt-3 text-sm font-semibold text-ink">{p.name}</span>}
          </>
        );
        const cls = "flex h-full flex-col items-center justify-center rounded-card border border-line bg-white p-6 text-center";
        return (
          <li key={p.id}>
            {p.website ? (
              <a href={p.website} target="_blank" rel="noopener noreferrer" className={`${cls} transition hover:border-brand`}>
                {inner}
              </a>
            ) : (
              <div className={cls}>{inner}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
