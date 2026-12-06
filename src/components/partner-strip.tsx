import Image from "next/image";
import Link from "next/link";
import { ArrowRight, School } from "lucide-react";
import { getPartnerSchools, type PartnerSchool } from "@/lib/content";
import { destinations } from "@/lib/destinations";

// Home page: a slowly scrolling row of partner universities (managed from the admin).
export async function PartnerStrip() {
  const schools = await getPartnerSchools();
  if (schools.length === 0) return null;

  return (
    <section className="overflow-hidden bg-surface py-24">
      <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-4 px-5">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-extrabold sm:text-4xl">Our partner universities</h2>
          <p className="mt-4 text-lg leading-relaxed">
            We work with universities across all seven of our destinations, and can apply to many more. Tell us where you would like to study.
          </p>
        </div>
        <Link href="/partners" className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:border-brand">
          See all universities <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div
        className="marquee mt-12 [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]"
        style={{ "--marquee-duration": `${Math.max(30, schools.length * 6)}s` } as React.CSSProperties}
      >
        <div className="marquee-track flex w-max">
          <ul className="flex gap-5 pr-5">
            {schools.map((s) => (
              <SchoolTile key={s.id} school={s} />
            ))}
          </ul>
          {/* Copy for a seamless loop; hidden from screen readers and keyboard. */}
          <ul className="flex gap-5 pr-5" aria-hidden="true">
            {schools.map((s) => (
              <SchoolTile key={s.id} school={s} hidden />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function SchoolTile({ school: s, hidden = false }: { school: PartnerSchool; hidden?: boolean }) {
  const d = destinations.find((x) => x.slug === s.country);
  return (
    <li className="w-64 shrink-0 sm:w-72">
      <Link
        href={`/partners#${s.country}`}
        tabIndex={hidden ? -1 : undefined}
        className="group block overflow-hidden rounded-card border border-line bg-white transition hover:border-brand"
      >
        <div className="relative aspect-[16/10] bg-brand-soft">
          {s.image ? (
            <Image src={s.image} alt={hidden ? "" : `${s.name} campus`} fill sizes="288px" className="object-cover transition duration-500 group-hover:scale-105" />
          ) : (
            <School className="absolute inset-0 m-auto h-10 w-10 text-brand-dark" aria-hidden />
          )}
          {s.logo && (
            <span className="absolute bottom-2.5 left-2.5 rounded-md bg-white/95 p-1.5 shadow-sm">
              <Image src={s.logo} alt="" width={96} height={40} className="h-6 w-auto max-w-[6rem] object-contain" />
            </span>
          )}
        </div>
        <div className="p-4">
          <p className="truncate font-display font-bold text-ink">{s.name}</p>
          <p className="mt-0.5 truncate text-sm">
            {d?.flag} {s.city ? `${s.city}, ` : ""}
            {d?.shortName}
          </p>
        </div>
      </Link>
    </li>
  );
}
