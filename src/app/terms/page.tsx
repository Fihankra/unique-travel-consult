import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms and conditions",
  description: `The terms that apply when you use the ${site.name} website and services.`,
};

const email = <a href={`mailto:${site.email}`}>{site.email}</a>;

const sections: LegalSection[] = [
  {
    title: "About these terms",
    body: (
      <p>
        These terms apply when you use this website and the services of {site.name} (“we”, “us”). By using the website, taking the eligibility check or
        applying through us, you agree to them. Please also read our <Link href="/privacy">privacy policy</Link>.
      </p>
    ),
  },
  {
    title: "Our services",
    body: (
      <>
        <p>We offer study abroad advice and application support, which may include:</p>
        <ul>
          <li>a free eligibility check and consultation;</li>
          <li>recommending countries, courses and universities;</li>
          <li>preparing and submitting university applications on your behalf;</li>
          <li>guidance on scholarships, accommodation and student visa applications.</li>
        </ul>
        <p>The exact services included in a paid application are described to you before you pay.</p>
      </>
    ),
  },
  {
    title: "The free eligibility check",
    body: (
      <p>
        The eligibility check is free and does not oblige you to use our paid services. Any feedback we give is based on the information you provide and is a
        guide only. It is not an offer of admission or a decision by any university or government.
      </p>
    ),
  },
  {
    title: "Fees and payment",
    body: (
      <>
        <p>
          If you choose to apply through us, we charge an application service fee. The amount, what it covers and any refund terms are shown to you before you
          pay. Payments are processed securely by Paystack.
        </p>
        <p>
          Our fee does not include costs charged by others, such as university application fees, tuition deposits and fees, English tests, visa fees, health
          surcharges, document translation, courier costs, accommodation or travel. You pay these directly to the organisations concerned unless we agree
          otherwise in writing.
        </p>
      </>
    ),
  },
  {
    title: "Refunds",
    body: (
      <p>
        Because we start working on your application as soon as you pay, the service fee is not refundable once that work has begun, unless the refund terms
        shown at payment say otherwise or the law requires it. If we are unable to provide the service we agreed, we will refund you. Refunds of tuition,
        deposits or visa fees are decided by the university or authority that received them, not by us.
      </p>
    ),
  },
  {
    title: "No guarantee of admission or visa",
    body: (
      <p>
        Universities decide who they admit and governments decide who receives a visa. We cannot guarantee an offer, a scholarship or a visa, and we are not
        responsible for their decisions, processing times or changes to their rules.
      </p>
    ),
  },
  {
    title: "Your responsibilities",
    body: (
      <>
        <ul>
          <li>Give us information and documents that are true, complete and your own.</li>
          <li>Tell us about any previous visa refusals or immigration history when asked.</li>
          <li>Reply to us and to universities on time, and meet deadlines for deposits, documents and visa appointments.</li>
          <li>Keep your login details for the application portal private.</li>
        </ul>
        <p>
          Submitting false or altered documents can lead to refusal, a ban from future applications and legal action. If we believe a document is not genuine,
          we will stop working on your application and no refund will be due.
        </p>
      </>
    ),
  },
  {
    title: "Information on this website",
    body: (
      <p>
        We work to keep the information on this website accurate, but entry requirements, fees, visa rules and work rights change often. Always check the
        latest details with us or the official source before making decisions. Photos are for illustration.
      </p>
    ),
  },
  {
    title: "Our liability",
    body: (
      <p>
        We provide our services with reasonable care and skill. To the extent the law allows, we are not liable for losses caused by the decisions of
        universities or authorities, by information you gave us that was wrong or incomplete, or by events outside our control. Our total liability to you is
        limited to the service fee you paid us. Nothing in these terms limits any rights you have by law that cannot be limited.
      </p>
    ),
  },
  {
    title: "Website use",
    body: (
      <p>
        Do not misuse this website, for example by trying to access other people&apos;s data, sending spam or uploading harmful files. The content, logo and
        design of this website belong to {site.name} and may not be copied without permission.
      </p>
    ),
  },
  {
    title: "Changes and contact",
    body: (
      <p>
        We may update these terms from time to time. The version that applies is the one shown when you use our services. If you have a question or a
        complaint, contact us at {email} and we will do our best to resolve it.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms and conditions"
      updated="6 December 2026"
      intro={<p>Please read these terms carefully. They explain what we do for you, what we ask of you, and how fees and refunds work.</p>}
      sections={sections}
    />
  );
}
