# Unique Travel Consult — Platform Plan

As of 2026-12-06 · Earlier version: https://claude.ai/artifact/6EoyYPczK2hyk1qD6XUvtj (this file is now the source of truth)

## Summary

A Next.js site on Vercel where students learn about seven destinations, take a free eligibility check, then pay an application fee through Paystack and complete their full application with documents in a personal portal. The Unique Travel Consult team manages eligibility leads, applications, payments and contact messages from a private admin dashboard.

The journey follows Study Now's approach: a short, free first step that captures the lead, and the long application only after the student is committed.

```
Visitor → Eligibility check (free, ~3 min) → Team reviews and contacts them
        → Create account → Pay application fee (Paystack) → Full application + documents in /portal
        → Team processes it in /admin → Status updates by email
```

**Client details**

| Item | Value |
| --- | --- |
| Business name | Unique Travel Consult |
| Destinations | USA, UK, Canada, Australia, Germany, Republic of Ireland, Finland (last three added 2026-12-06) |
| WhatsApp / phone (UK) | +44 7501 781029 (changed 2026-12-06; alternative: +44 7384 315054) |
| WhatsApp / phone (Ghana) | +233 54 425 4471 |
| Email | uniquetravelconsult25@gmail.com |
| Brand colours | Navy #012562 and gold #FDBB01, from the logo |

## What we take from the reference sites

| Site | What it does well | What we borrow |
| --- | --- | --- |
| [Study Now](https://www.studynow.org.uk/apply) | Free 6-step eligibility check (age, country, qualification, grade, study gaps, English test, subject, level, destination, budget, scholarship, visa refusals, contact details, preferred contact method and time, intake); team calls back within 48 hours | The eligibility check and the "short first, full application later" journey |
| [Go Overseas](https://www.gooverseas.com/study-abroad) | Guides on cost, benefits and program types; scholarships | Cost-and-requirements guides per country, FAQ |
| [GoAbroad](https://www.goabroad.com/study-abroad/search/ghana/kumasi/study-abroad-1) | Filterable program search | A school/program finder, after launch |
| UCAS | Nationality, visa history and residence questions | Visa history section of the full application |

## Sitemap

- **Public site**
    - Home, Destinations (USA, UK, Canada, Australia, Germany, Ireland, Finland), How it works, Requirements, FAQ, Testimonials
    - **Partner schools** (`/partners`): list filterable by country; each destination page also shows its partner schools
    - **About us** (`/about`): story, team, partner companies and study abroad platforms, certificates and licences
    - **Check your eligibility** (`/eligibility`): the free multi-step check
    - **Contact** (`/contact`): contact form, WhatsApp buttons, email
    - Privacy policy and terms
- **Applicant portal** (`/portal`)
    - Sign up / log in
    - Pay application fee (Paystack)
    - My application: multi-step form, saves progress
    - My documents: upload, replace, see what is missing
    - Status tracker and messages from the team
- **Admin dashboard** (`/admin`)
    - Overview: counts of new eligibility checks, messages, paid applications
    - Eligibility leads: list, filter, mark contacted, convert to applicant
    - Applications: search, filter, detail view, documents, notes, status changes, CSV export
    - Payments: list of Paystack transactions and their status
    - Messages: contact form inbox with status (new, in progress, resolved) and internal notes
    - Content: partner schools, partner companies and platforms, certificates and licences (add, edit, reorder, hide)
    - Team users and roles (admin, counsellor)

## Key features

**1. Eligibility check (free, no login)**

Short steps with tap-to-choose answers, modelled on Study Now:

1. About you: age range, country you are applying from
2. Education: highest qualification (WASSCE, DBE, diploma, degree, master's), grade, study gaps
3. English: test taken (IELTS, TOEFL, PTE, Duolingo, WASSCE English only, none yet) and score
4. Study plans: subject area, level, destination (up to 3), preferred intake
5. Money and visa: tuition budget, scholarship needed, any previous visa refusal
6. Contact: full name, email, phone, WhatsApp, preferred contact method, best time, consent

Result: saved to `eligibility_checks`, email alert to the team, thank-you page saying the team will reply within 48 hours, with buttons to WhatsApp now or start the paid application.

**2. Payment (Paystack)**

- The student creates an account, then pays the application fee before the full application opens
- Paystack Inline/Popup checkout (card, mobile money); amount set by the client
- The server verifies every payment with Paystack (webhook plus verify call) before unlocking the application; the client never decides that a payment succeeded
- Payments are stored in a `payments` table and shown in the admin dashboard

**3. Full application (in the portal, after payment, saves progress)**

1. Personal details: first name, middle name, surname, date of birth, gender, city of birth, country of birth, nationality, marital status
2. Contact: email, phone, WhatsApp, residential address (street, city, region, country)
3. Passport and visa history: passport number, issue date, expiry date, place of issue; previous visas to any of the destination countries; any refusal with explanation
4. Education: highest qualification, school, years attended, grade, WASSCE English grade (C6 or better), study gaps with reason, English test and score
5. Study plans: destination, level, course, intake, budget, scholarship
6. Funding: self or sponsor; sponsor name, relationship, occupation
7. Emergency contact: name, relationship, phone
8. Documents (see below)
9. Review and submit, with consent to data processing

Details already given in the eligibility check are pre-filled.

**Documents**

Birth certificate, passport, academic certificate, academic transcript, personal statement (or "I need help writing it"), CV, recommendation letter(s), proof of funds, English test result (optional).

- PDF, JPG or PNG, up to 10 MB each, stored in private Supabase Storage; only the applicant and staff can open them, through short-lived links
- A checklist shows what is still missing; documents can be uploaded after submitting

**4. Contact form and messages**

- Fields: name, email, phone/WhatsApp, subject (general, eligibility, payment, application, other), message
- Saved to `inquiries`, email alert to the team
- In the admin inbox each message has a status (new, in progress, resolved), assignee and internal notes; staff reply by email or WhatsApp from the message

**5. Partners and credentials (managed from the admin dashboard)**

Everything here is edited in `/admin/content`; no code change needed to update the site.

- **Partner schools:** name, logo, country, city, website, short description, levels offered, featured flag. Shown on `/partners`, on the matching destination page, and as a logo strip on the home page (featured ones)
- **Partner companies and study abroad platforms:** name, logo, type (company or platform), website, short description. Shown on the About page as trust signals
- **Certificates and licences:** title, issuing body, licence or certificate number, issue and expiry dates, image or PDF. Shown on the About page; PDFs open in a viewer
- Each item has a published flag and a sort order, so the team can prepare an entry before it goes live
- Logos and certificate files go to a public `site-assets` storage bucket (only staff can upload)

**6. Admin dashboard**

- Role-protected (`/admin`), staff only (admin, counsellor)
- Tables with search and filters for eligibility leads, applications, payments and messages
- Application detail: every field, document previews, internal notes, status history, one-click WhatsApp chat
- Status changes email the applicant: Submitted, Under review, Documents needed, Applied to school, Offer received, Visa stage, Completed
- CSV export

## Stack and data model

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16 (App Router, TypeScript) | Server actions for forms, good SEO |
| Styling | Tailwind CSS 4 | Consistent components fast |
| Forms | React Hook Form + Zod | Multi-step validation shared by client and server |
| Database, auth, files | Supabase (Postgres, Auth, Storage) | Row-level security keeps each applicant's data private |
| Payments | Paystack | Card and mobile money in Ghana; webhooks for verification |
| Email | Resend | Alerts to the team and status emails to applicants |
| Hosting | Vercel | Preview URL per push |
| Analytics | Vercel Analytics | No setup |

**Tables** (schema in `supabase/migrations/`; pushed to Supabase on 2026-12-06)

| Table | Main fields |
| --- | --- |
| profiles | id, role (applicant, counsellor, admin), names, phone, WhatsApp, email |
| eligibility_checks | answers from the six steps, contact details, status (new, contacted, converted, not eligible), assigned to, linked profile |
| payments | applicant, application, Paystack reference, amount, currency, status, paid at, raw verification |
| applications | applicant, status, all sections of the full application, submitted at |
| documents | application, type, file path, verified flag |
| status_history | application, from, to, changed by, note |
| notes | internal notes on applications, eligibility checks or messages |
| inquiries | contact messages: name, email, phone, subject, message, status, assigned to |
| partner_schools | name, logo path, country, city, website, description, levels, featured, published, sort order |
| partners | name, logo path, type (company, platform), website, description, published, sort order |
| credentials | title, issuer, number, issued on, expires on, file path, published, sort order |

## Brand and design direction

| Role | Colour | Use |
| --- | --- | --- |
| Gold | #FDBB01 | Buttons, highlights, step numbers |
| Navy (ink) | #012562 | Headings, dark sections, footer, secondary buttons |
| Surface | White and warm grey #F7F7F5 | Backgrounds and cards |
| Text | Slate #475467 | Body copy |
| Status | Green, amber, red | Portal and dashboard only |

- **Logo:** the client's logo (`docs/Unique Travel Consult Logo.png`), cleaned and exported to `public/brand/logo.png` and a white version for dark backgrounds; the icon (`docs/icon.png`) is the favicon and app icon
- **Hero:** large photos of beautiful places in each destination (New York, Toronto, Sydney, London, Berlin, Dublin, Helsinki), rotating or tied to the destination the visitor picks, with the headline and the eligibility-check button over them
- **Type:** Plus Jakarta Sans for headings, Inter for body
- **Feel:** generous spacing, rounded corners, plain section headings with no eyebrow labels, one clear call to action per section

## Milestones

| Phase | Scope | Status |
| --- | --- | --- |
| 1 · Foundation | Repo, Vercel deploy, brand, home page, WhatsApp button | Done |
| 2 · Public site + leads | ~~Push database schema~~, ~~destination photo hero~~, ~~contact form → inbox~~ (with study details), ~~mobile menu~~, ~~eligibility check → leads~~, ~~FAQ~~, ~~About~~, ~~Partner universities (14 seeded)~~, ~~Student stories~~, ~~Blog~~, ~~Terms~~, ~~Privacy~~ (done); email alerts; client to review legal pages, FAQ and partner list | In progress |
| 3 · Admin dashboard (part 1) | ~~Staff login~~, ~~messages inbox~~, ~~eligibility leads~~ (status, assign, notes), ~~analytics + security log~~, ~~team and roles (admins create roles with chosen permissions; always one admin)~~, ~~My account (change password)~~, ~~dashboard overview, collapsible sidebar, pagination, modals~~, ~~About and Partners pages~~ ~~content manager at /admin/content (universities, programmes, student stories, blog, partners, credentials; image uploads)~~ (done) | Done |
| 4 · Student portal + payment | ~~Approve a lead → invite link (email via Resend, or copy link for WhatsApp)~~, ~~student login / forgot password~~, ~~portal: progress tracker, document checklist uploads, messages with consultant~~, ~~admin: Students list + review documents, stages, consultant, default document checklist~~ (done); Resend domain + key; Paystack fee (client to confirm amount and timing) | In progress |
| 5 · Full application | Multi-step application, document uploads, status tracker, status emails | |
| 6 · Admin (part 2) + launch | Applications, payments, notes, CSV export, SEO, domain, go live | |

Later: school and program finder, blog, online consultation booking.

## Decisions needed

- [x] Backend: Supabase
- [x] Logo and icon: supplied by the client
- [x] Journey: Study Now style eligibility check first, paid full application after
- [x] Payments: Paystack
- [ ] Application fee amount and currency (GHS, or also USD/GBP for applicants outside Ghana)
- [ ] Is the fee refundable, and what does it cover? (shown on the payment page and in the terms)
- [ ] Paystack account: the client's business account and its live/test keys
- [ ] Recommendation letters: one, or two (lecturer and employer)?
- [ ] Proof of funds: keep as a required document?
- [ ] Domain name and who registers it
- [ ] Email for alerts: the Gmail address, or a new one on the domain (needed for Resend sending)
- [ ] Content: About text, testimonials, student count; first list of partner schools, partner companies/platforms, and certificates/licences (the team can also enter these in the admin once it is built)
