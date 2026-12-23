import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Compass, FileText, GraduationCap, Handshake, HeartHandshake, MapPin, MessageCircle, Plane, ShieldCheck, Stamp, Wallet } from "lucide-react";
import { CredentialList } from "@/components/content/credential-list";
import { PartnerLogos } from "@/components/content/partner-logos";
import { CtaBand } from "@/components/cta-band";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { getCredentials, getPartners } from "@/lib/content";
import { destinations } from "@/lib/destinations";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About us",
  description: `About ${site.name}: study abroad advisers in the UK and Ghana helping students apply to universities in the USA, UK, Canada, Australia, Germany, Ireland and Finland.`,
};

const services = [
  { icon: Compass, title: "Course and country advice", text: "A free consultation to match your grades, budget and goals with the right country and course." },
  { icon: GraduationCap, title: "University applications", text: "We shortlist universities, prepare your applications and follow them up until you have an offer." },
  { icon: FileText, title: "Documents and statements", text: "We check every document and help you write a personal statement that sounds like you." },
  { icon: Wallet, title: "Scholarships and funding", text: "We look for scholarships and tuition discounts you qualify for, and explain proof of funds." },
  { icon: Stamp, title: "Student visa support", text: "We guide you through the visa application and prepare you for any interview." },
  { icon: Plane, title: "Pre-departure help", text: "Accommodation, what to pack and what to do in your first week, so you arrive ready." },
];

const values = [
  { icon: ShieldCheck, title: "Honest advice", text: "We tell you what is realistic, including when a course or country is not the right fit." },
  { icon: MessageCircle, title: "Easy to reach", text: "Talk to a real person on WhatsApp or phone, in the UK or Ghana." },
  { icon: HeartHandshake, title: "With you to the end", text: "One team from your first question until you land, and after." },
];

export default async function AboutPage() {
  const [partners, credentials] = await Promise.all([getPartners(), getCredentials()]);
  const companies = partners.filter((p) => p.type === "company");
  const platforms = partners.filter((p) => p.type === "platform");

  return (
    <>
      <PageHeader
        title="About Unique Travel Consult"
        intro="We help students from Ghana, Nigeria, the UK and beyond get into universities abroad, from choosing a course to getting a visa. Our team works from the United Kingdom and Ghana."
      />

      <section className="mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-2">
        <div>
          <h2 className="text-3xl font-extrabold">Who we are</h2>
          <div className="mt-5 grid gap-4 text-lg leading-relaxed">
            <p>
              Applying to study abroad means choosing between thousands of courses, understanding entry rules that differ in every country, and getting a visa
              right the first time. It is easy to lose time and money on the wrong choice.
            </p>
            <p>
              {site.name} exists to make that simpler. We listen to what you want to study and what you can afford, then guide you step by step to a university
              place in one of {destinations.length} countries.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap gap-2">
            {destinations.map((d) => (
              <Link key={d.slug} href={`/destinations/${d.slug}`} className="inline-flex items-center gap-2 rounded-full border border-line px-3.5 py-1.5 text-sm font-semibold text-ink transition hover:border-brand hover:bg-brand-soft">
                <span>{d.flag}</span> {d.shortName}
              </Link>
            ))}
          </div>
        </div>
        <ul className="grid gap-4 self-start">
          {values.map((v) => (
            <li key={v.title} className="flex gap-4 rounded-card border border-line p-5">
              <v.icon className="mt-0.5 h-6 w-6 shrink-0 text-brand-dark" />
              <div>
                <p className="font-display font-bold text-ink">{v.title}</p>
                <p className="mt-1">{v.text}</p>
              </div>
            </li>
          ))}
          <li className="flex gap-4 rounded-card border border-line p-5">
            <MapPin className="mt-0.5 h-6 w-6 shrink-0 text-brand-dark" />
            <div>
              <p className="font-display font-bold text-ink">United Kingdom and Ghana</p>
              <p className="mt-1">Most of our work happens online, so we can help you wherever you are applying from.</p>
            </div>
          </li>
        </ul>
      </section>

      <section className="bg-surface py-20">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-3xl font-extrabold">What we do</h2>
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => (
              <li key={s.title} className="rounded-card border border-line bg-white p-6">
                <s.icon className="h-7 w-7 text-brand-dark" />
                <p className="mt-4 font-display text-lg font-bold text-ink">{s.title}</p>
                <p className="mt-1.5">{s.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="partners" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-20">
        <h2 className="text-3xl font-extrabold">Our partners</h2>
        <p className="mt-3 max-w-2xl text-lg">
          Companies and study abroad platforms we work with. Looking for universities?{" "}
          <Link href="/partners" className="font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4">
            See our partner universities
          </Link>
          .
        </p>
        <div className="mt-10 grid gap-10">
          {partners.length === 0 && (
            <EmptyState icon={Handshake} title="Partners coming soon">
              We are adding the companies and platforms we work with. Check back shortly.
            </EmptyState>
          )}
          {companies.length > 0 && (
            <div>
              <h3 className="mb-4 text-lg font-bold">Partner companies</h3>
              <PartnerLogos partners={companies} />
            </div>
          )}
          {platforms.length > 0 && (
            <div>
              <h3 className="mb-4 text-lg font-bold">Study abroad platforms</h3>
              <PartnerLogos partners={platforms} />
            </div>
          )}
        </div>
      </section>

      <section id="credentials" className="scroll-mt-24 bg-surface py-20">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-3xl font-extrabold">Certificates and licences</h2>
          <p className="mt-3 max-w-2xl text-lg">Our registrations and accreditations, so you know who you are working with.</p>
          <div className="mt-10">
            {credentials.length === 0 ? (
              <EmptyState icon={BadgeCheck} title="Certificates coming soon">
                We are uploading our business registration and accreditation documents. Ask us on WhatsApp if you would like to see them now.
              </EmptyState>
            ) : (
              <CredentialList credentials={credentials} />
            )}
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
