import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: `How ${site.name} collects, uses and protects your personal information.`,
};

const email = <a href={`mailto:${site.email}`}>{site.email}</a>;

const sections: LegalSection[] = [
  {
    title: "Who we are",
    body: (
      <p>
        {site.name} (“we”, “us”) is a study abroad consultancy with team members in the United Kingdom and Ghana. We are responsible for the personal
        information you give us through this website, WhatsApp, phone and email. You can contact us about privacy at any time at {email}.
      </p>
    ),
  },
  {
    title: "Information we collect",
    body: (
      <>
        <p>We only collect what we need to advise you and handle your application:</p>
        <ul>
          <li>
            <strong>Contact form:</strong> your name, email, phone number, location, study plans and message.
          </li>
          <li>
            <strong>Eligibility check:</strong> your age range, where you are applying from, qualifications and grades, English test results, study plans, budget,
            any previous visa refusal, and your contact details.
          </li>
          <li>
            <strong>Full application:</strong> your personal details, education and work history, and the documents you upload, such as your passport,
            certificates, transcripts, CV, personal statement, recommendation letters and proof of funds.
          </li>
          <li>
            <strong>Payments:</strong> the amount, date and status of your payment. Card and mobile money details are entered on Paystack&apos;s secure page and are
            never stored by us.
          </li>
          <li>
            <strong>Visits and security information:</strong> when you visit, we record the page, the site that sent you, your approximate location
            (country and city), your device and browser type, and your IP address. We use this to understand how the site is used and to detect and block
            attacks and spam.
          </li>
        </ul>
      </>
    ),
  },
  {
    title: "How we use your information",
    body: (
      <>
        <ul>
          <li>To reply to your messages and give you advice about studying abroad.</li>
          <li>To assess your eligibility and recommend countries, courses and universities.</li>
          <li>To prepare and submit applications to universities and support your student visa application, when you ask us to.</li>
          <li>To take payment for our services and keep financial records.</li>
          <li>To understand which pages are useful and how people find us, using our own visit statistics (no advertising or third-party trackers).</li>
          <li>To keep our website secure and prevent spam, fraud and attacks, for example by blocking addresses that probe for weaknesses.</li>
        </ul>
        <p>We do not sell your information, and we do not send you marketing messages unless you agree to receive them.</p>
      </>
    ),
  },
  {
    title: "Our legal reasons for using it",
    body: (
      <p>
        We use your information to take steps you ask for before entering into a service with us and to provide that service (contract), to meet legal and
        accounting obligations (legal obligation), and to run and protect our business, for example preventing spam (legitimate interests). Where we rely on your
        consent, such as contacting you after the eligibility check, you can withdraw it at any time.
      </p>
    ),
  },
  {
    title: "Who we share it with",
    body: (
      <>
        <p>We share your information only when needed to provide our service:</p>
        <ul>
          <li>Universities and colleges you apply to through us.</li>
          <li>Where you ask us to help with a visa, the relevant immigration authority or its visa application centre.</li>
          <li>
            Service providers who work for us under contract: website and database hosting (Vercel and Supabase), payment processing (Paystack), and email and
            messaging services.
          </li>
          <li>Authorities, where the law requires us to.</li>
        </ul>
      </>
    ),
  },
  {
    title: "International transfers",
    body: (
      <p>
        Studying abroad means your information will be sent to universities and authorities in the country you choose, and our service providers may store data
        outside your home country. When we transfer data, we use providers with appropriate safeguards in place, such as standard contractual clauses.
      </p>
    ),
  },
  {
    title: "How long we keep it",
    body: (
      <p>
        We keep enquiries and eligibility checks for up to two years after our last contact with you, so we can pick up where we left off if you come back.
        Application records and documents are kept for as long as we support your application and then for up to six years for legal and accounting purposes.
        IP addresses recorded with page visits are deleted after 30 days, and security records (such as blocked attacks and failed staff logins)
        after 90 days. You can ask us to delete your information sooner, unless we must keep it by law.
      </p>
    ),
  },
  {
    title: "How we protect it",
    body: (
      <p>
        Your information is stored in secured databases with access controls, so applicants can see only their own records and only authorised staff can see
        applications. Uploaded documents are kept in private storage and are never publicly accessible. Connections to this website are encrypted.
      </p>
    ),
  },
  {
    title: "Your rights",
    body: (
      <>
        <p>
          Depending on where you live, including under UK data protection law and Ghana&apos;s Data Protection Act, you can ask us to:
        </p>
        <ul>
          <li>give you a copy of the information we hold about you;</li>
          <li>correct information that is wrong or incomplete;</li>
          <li>delete your information, or stop or limit how we use it;</li>
          <li>send your information to you or another organisation in a common format.</li>
        </ul>
        <p>
          Email {email} to make a request. We will reply within one month. If you are unhappy with how we handle your information, you can complain to the UK
          Information Commissioner&apos;s Office or Ghana&apos;s Data Protection Commission.
        </p>
      </>
    ),
  },
  {
    title: "Cookies",
    body: (
      <p>
        We use only the cookies needed for the website to work, such as keeping you signed in to your application. Our visit statistics do not use cookies
        or store anything on your device, and we do not use advertising or tracking cookies. If your browser sends a “Do Not Track” or Global Privacy Control
        signal, we do not record your visits in our statistics. If this changes, we will update this policy and ask for your consent where required.
      </p>
    ),
  },
  {
    title: "Students under 18",
    body: (
      <p>If you are under 18, please ask a parent or guardian to read this policy with you. We will involve them before you sign up for a paid service.</p>
    ),
  },
  {
    title: "Changes to this policy",
    body: (
      <p>
        We may update this policy from time to time. The date at the top shows when it last changed. See also our <Link href="/terms">terms and conditions</Link>.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      updated="23 December 2026"
      intro={<p>Your documents and personal details are important. This policy explains what we collect, why, who we share it with and the choices you have.</p>}
      sections={sections}
    />
  );
}
