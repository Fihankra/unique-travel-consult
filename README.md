# Unique Travel Consult

Study-abroad website and application platform for **Unique Travel Consult** (USA, UK, Canada, Australia, Germany, Ireland, Finland).

- Plan: https://claude.ai/artifact/6EoyYPczK2hyk1qD6XUvtj
- Stack: Next.js 16 (App Router, TypeScript), Tailwind CSS 4, Supabase (Postgres, Auth, Storage), Vercel

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in Supabase keys (optional for the public site)
npm run dev
```

Open http://localhost:3000.

## Supabase setup

1. Create a project at https://supabase.com.
2. In the SQL editor, run `supabase/migrations/0001_initial_schema.sql` (tables, row level security, private `documents` bucket).
3. Copy the project URL and publishable key into `.env.local` and into Vercel's environment variables.
4. Make yourself an admin: `update public.profiles set role = 'admin' where email = '<you>';`

## Deploy to Vercel

Push to GitHub, import the repo in Vercel, add the env vars from `.env.example`, deploy. Every push gets a preview URL to share with the client.

## Project layout

| Path | What |
| --- | --- |
| `src/lib/site.ts` | Client details, WhatsApp numbers, requirements, steps |
| `src/lib/destinations.ts` | Destination page content (draft, confirm with client) |
| `src/app/` | Pages: home, destinations, how it works, requirements, contact, apply |
| `src/components/` | Header, footer, logo, WhatsApp button |
| `src/lib/supabase/` | Browser and server Supabase clients |
| `src/proxy.ts` | Session refresh + protection for `/portal` and `/admin` |
| `supabase/migrations/` | Database schema |
| `public/brand/` | Flyer and the logo cropped from it (replace with the original file) |

## Roadmap

1. Foundation: brand, home page, WhatsApp, Vercel deploy  ← this scaffold
2. Public site: destination content, FAQ, contact/consultation form
3. Applications: login, multi-step form, document uploads, status tracker, email alerts
4. Admin dashboard, SEO, domain, launch
