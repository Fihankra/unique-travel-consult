# Unique Travel Consult — Platform Plan

As of 2026-12-06 · Live doc: https://claude.ai/artifact/6EoyYPczK2hyk1qD6XUvtj

## Summary

We build a Next.js site on Vercel where students learn about four destinations, check the requirements, and submit a full application with documents, which the Unique Travel Consult team then manages from a private admin dashboard. The marketing site and a working application form are the first public milestone; the applicant portal and admin tools follow.

**Client details (from the flyer)**

| Item | Value |
| --- | --- |
| Business name | Unique Travel Consult |
| Destinations | USA, Canada, Australia, UK |
| WhatsApp / phone (UK) | +44 7392 667315 |
| WhatsApp / phone (Ghana) | +233 54 425 4471 |
| Email | uniquetravelconsult25@gmail.com |
| Brand colours | Golden yellow, black, white; red and green as accents |

**Requirements the form must collect**

1. Academic certificates: degree, DBE, or WASSCE (English at C6 or better)
2. Two recommendation letters: one from a lecturer, one from an employer
3. Passport
4. Academic transcripts
5. CV
6. Personal statement (the team guides applicants on this)
7. Proof of funds (bank statement)

## What we take from the reference sites

Study Now is the closest model: it is an agency like our client, while GoAbroad and Go Overseas are program marketplaces whose search and review features matter less here.

| Site | What it does well | What we borrow |
| --- | --- | --- |
| [Study Now](https://www.studynow.org.uk/) | Agency site: free consultation, shortlist, apply, visa help; destination pages; partner universities; testimonials; events; prominent Apply button | Overall structure, "how it works" steps, destination pages, trust signals (student count, partners), Apply CTA everywhere |
| [Go Overseas](https://www.gooverseas.com/study-abroad) | Clear guides on cost, benefits and program types; scholarships; alumni reviews | Cost-and-requirements guides per country, FAQ, scholarship notes |
| [GoAbroad](https://www.goabroad.com/study-abroad/search/ghana/kumasi/study-abroad-1) | Filterable program search, reviews, articles | A simple school/program list per country with filters, added in a later phase |

Where we go further than all three: a real online application with document uploads and a status tracker, so applicants stop sending files over WhatsApp.

## Sitemap

- **Public site**
    - Home: hero, destinations, how it works, requirements, testimonials, Apply CTA
    - Destinations: one page each for USA, Canada, Australia, UK (why study there, costs, intakes, visa basics, requirements)
    - How it works: consultation, shortlist, application, offer, visa, travel
    - Requirements: the seven documents, with tips and a downloadable checklist
    - About us
    - Testimonials
    - FAQ
    - Contact: form, WhatsApp buttons, email
    - Apply / Book a free consultation
    - Privacy policy and terms
- **Applicant portal** (`/portal`)
    - Sign up / log in
    - My application: multi-step form, save and continue later
    - My documents: upload, replace, see what is missing
    - Status tracker
    - Messages from the team
- **Admin dashboard** (`/admin`)
    - Overview: new applications, counts by status and destination
    - Applicants list: search, filter, export CSV
    - Applicant detail: profile, documents, notes, status changes
    - Content: testimonials, FAQs, destination info (later phase)
    - Team users and roles

## Key features

**Application form (multi-step, saves progress)**

1. Personal details: full name, date of birth, gender, nationality, phone, WhatsApp number, email, address
2. Passport: number, expiry date, upload of the data page
3. Education: highest qualification (degree, DBE, WASSCE), institution, year, grades, WASSCE English grade with a check that it is C6 or better
4. Study plans: destination (USA, Canada, Australia, UK), level (undergraduate, postgraduate, diploma), course of interest, preferred intake, budget
5. Documents: certificates, transcripts, CV, two recommendation letters, personal statement (or "I need help writing it"), bank statement
6. Review and submit, with consent to data processing

**Document handling**

- PDF, JPG or PNG, up to 10 MB each
- Files go to private storage; only the applicant and the admin team can open them, through short-lived links
- A checklist shows which of the seven documents are still missing

**Applicant portal**

- Email login (magic link or password)
- Status tracker: Submitted, Under review, Documents needed, Applied to school, Offer received, Visa stage, Completed
- Email on every status change

**Admin dashboard**

- Table of applicants with filters by status, destination, intake and date
- Detail view with every field, document previews, internal notes and status history
- One-click WhatsApp chat with the applicant
- CSV export
- Roles: admin and counsellor

**Contact and WhatsApp**

- Floating WhatsApp button on every page, opening `wa.me/447392667315` or `wa.me/233544254471` with a prefilled message
- Contact form and a "Book a free consultation" form, both landing in the dashboard and emailing the team
- New-application email alert to uniquetravelconsult25@gmail.com

**Trust and growth**

- Testimonials, partner logos when available, student count
- SEO per destination page, Open Graph images, Vercel Analytics

## Stack and data model

Decided: Next.js on Vercel with Supabase. One free-tier service covers the database, logins and private file storage, and it can move to a paid plan when the client goes live.

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16 (App Router, TypeScript) | Built by Vercel, server actions for forms, good SEO |
| Styling | Tailwind CSS 4 (+ shadcn/ui when needed) | Clean, consistent components fast |
| Forms | React Hook Form + Zod | Multi-step validation shared by client and server |
| Database, auth, files | Supabase (Postgres, Auth, Storage) | Row-level security keeps each applicant's files private |
| Email | Resend | Status and new-application emails |
| Hosting | Vercel (preview URL per push) | Client sees every change on a link |
| Analytics | Vercel Analytics | No setup |

**Tables** (see `supabase/migrations/0001_initial_schema.sql`)

| Table | Main fields |
| --- | --- |
| profiles | id, role (applicant, counsellor, admin), full name, phone, WhatsApp, email |
| applications | id, applicant id, destination, level, course, intake, budget, education details, WASSCE English grade, status, submitted at |
| documents | id, application id, type (one of the seven), file path, uploaded at, verified flag |
| status_history | application id, from, to, changed by, note, date |
| notes | application id, author, text, date (internal only) |
| inquiries | name, phone, email, destination, message, source (contact or consultation), date |

## Brand and design direction

The flyer's golden yellow and black become a calm, premium palette: mostly white space and deep charcoal, with yellow used for buttons and highlights only. The flyer's red and green stay out of the site except for status colours.

| Role | Colour | Use |
| --- | --- | --- |
| Primary | Golden yellow, about #FDB913 (to match from the logo file) | Buttons, highlights, active states |
| Ink | Near-black #111111 | Headings, footer, dark sections |
| Surface | White #FFFFFF and warm grey #F7F7F5 | Backgrounds and cards |
| Text | Slate #475467 | Body copy |
| Status | Green for approved, amber for pending, red for missing | Portal and dashboard only |

- **Type:** Plus Jakarta Sans for headings, Inter for body text
- **Imagery:** real students and campus skylines like the flyer, with yellow corner accents echoing the flyer's rounded yellow panel
- **Logo:** the chevron mark and wordmark from the top right of the flyer; a temporary SVG recreation is in `src/components/logo.tsx` until the original file arrives
- **Feel:** generous spacing, rounded corners (12 px), soft shadows on cards, no clutter; one clear call to action per section ("Start your application")
- **Home page flow:** hero with destinations and an Apply button, destinations grid, how-it-works steps, requirements checklist, testimonials, WhatsApp banner, footer with contacts

## Milestones

The client gets a live Vercel link in week 1 and every push after that updates it. Week counts are estimates.

| Phase | When | Scope | Gate |
| --- | --- | --- | --- |
| 1 · Foundation | Week 1 | Repo + Vercel deploy, brand colours and logo, home page, WhatsApp button | Client likes the look |
| 2 · Public site | Weeks 2–3 | Four destination pages, How it works, FAQ, Requirements page, contact + consultation form | Content signed off |
| 3 · Applications | Weeks 3–5 | Supabase + logins, multi-step form, document uploads, status tracker, email alerts | Test applications pass |
| 4 · Admin + launch | Weeks 5–6 | Admin dashboard, notes, CSV export, SEO, analytics, domain, go live | Client approves launch |

Later, after launch: a school and program finder per country, a blog for guides, online consultation booking, and payment of service fees.

**Status:** Phase 1 scaffold done (home, destinations, requirements, how it works, contact, apply placeholder, Supabase clients, proxy, schema).

## Decisions needed

- [x] Backend: Supabase (chosen 2026-12-06)
- [ ] Logo: is there an original file (SVG, AI or high-res PNG)? If not, rebuild it from the flyer
- [ ] Domain name, and who registers it (Vercel's `*.vercel.app` URL works until then)
- [ ] Content from the client: testimonials, partner schools, student count, team photos, About text
- [ ] Service fees and whether the site shows them
- [ ] Which email address receives alerts: the Gmail on the flyer, or a new address on the domain
