-- Unique Travel Consult: initial schema
-- Applied with `supabase db push`. See docs/PLAN.md for the product flow.
--
-- Writes that must not be trusted to the browser (payments, unlocking an
-- application after payment, role changes) are done server-side with the
-- secret key, which bypasses row level security.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('applicant', 'counsellor', 'admin');
create type public.destination as enum ('usa', 'canada', 'australia', 'uk');
create type public.lead_status as enum ('new', 'contacted', 'converted', 'not_eligible', 'closed');
create type public.inquiry_status as enum ('new', 'in_progress', 'resolved');
create type public.payment_status as enum ('pending', 'success', 'failed', 'abandoned');
create type public.application_status as enum (
  'draft', 'submitted', 'under_review', 'documents_needed',
  'applied_to_school', 'offer_received', 'visa_stage', 'completed', 'withdrawn'
);
create type public.document_type as enum (
  'birth_certificate', 'passport', 'academic_certificate', 'transcript',
  'personal_statement', 'cv', 'recommendation_lecturer', 'recommendation_employer',
  'proof_of_funds', 'english_test'
);
create type public.partner_type as enum ('company', 'platform');

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role public.user_role not null default 'applicant',
  first_name text,
  middle_name text,
  surname text,
  email text,
  phone text,
  whatsapp text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Is the current user staff? security definer so policies on profiles do not recurse.
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role in ('counsellor', 'admin')
  );
$$;

-- The current user's role (security definer to avoid policy recursion on profiles)
create or replace function public.current_user_role() returns public.user_role
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = (select auth.uid());
$$;

-- Create a profile on sign-up
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, first_name, surname, phone)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'first_name',
    new.raw_user_meta_data ->> 'surname',
    new.raw_user_meta_data ->> 'phone'
  );
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Eligibility checks (free, no login)
-- ---------------------------------------------------------------------------
create table public.eligibility_checks (
  id uuid primary key default gen_random_uuid(),
  -- step 1: about you
  age_range text,
  applying_from text,
  -- step 2: education
  highest_qualification text,
  grade text,
  study_gap text,
  -- step 3: English
  english_test text,
  english_score text,
  -- step 4: study plans
  subject_areas text[] not null default '{}',
  study_level text,
  destinations public.destination[] not null default '{}',
  preferred_intake text,
  -- step 5: money and visa
  budget text,
  scholarship text,
  visa_refusal text,
  -- step 6: contact
  full_name text not null,
  email text not null,
  phone text not null,
  whatsapp text,
  contact_method text,
  contact_times text[] not null default '{}',
  consent_given_at timestamptz not null default now(),
  -- team workflow
  status public.lead_status not null default 'new',
  assigned_to uuid references public.profiles on delete set null,
  profile_id uuid references public.profiles on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Applications (full application, unlocked after payment)
-- ---------------------------------------------------------------------------
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  applicant_id uuid not null references public.profiles on delete cascade,
  eligibility_check_id uuid references public.eligibility_checks on delete set null,
  status public.application_status not null default 'draft',
  fee_paid_at timestamptz,               -- set by the server after Paystack verification
  -- 1. personal
  first_name text,
  middle_name text,
  surname text,
  date_of_birth date,
  gender text,
  city_of_birth text,
  country_of_birth text,
  nationality text,
  marital_status text,
  -- 2. contact
  email text,
  phone text,
  whatsapp text,
  address_line text,
  address_city text,
  address_region text,
  address_country text,
  -- 3. passport and visa history
  passport_number text,
  passport_issue_date date,
  passport_expiry_date date,
  passport_place_of_issue text,
  previous_visas public.destination[] not null default '{}',
  visa_refused boolean,
  visa_refusal_details text,
  -- 4. education
  highest_qualification text,            -- WASSCE, DBE, diploma, degree, master's, other
  institution text,
  start_year int,
  end_year int,
  grades text,
  wassce_english_grade text,             -- must be C6 or better
  study_gap_details text,
  english_test text,
  english_score text,
  -- 5. study plans
  destination public.destination,
  study_level text,
  course text,
  preferred_intake text,
  budget text,
  needs_scholarship boolean,
  -- 6. funding
  funding_source text,                   -- self, sponsor
  sponsor_name text,
  sponsor_relationship text,
  sponsor_occupation text,
  -- 7. emergency contact
  emergency_name text,
  emergency_relationship text,
  emergency_phone text,
  -- 8/9
  needs_statement_help boolean not null default false,
  consent_given_at timestamptz,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Applicants may only move their own application from draft / documents_needed to submitted.
-- Everything else about status, payment and ownership is for staff or the server.
create or replace function public.guard_application_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.role()) = 'service_role' or public.is_staff() then
    return new;
  end if;
  if new.applicant_id <> old.applicant_id
     or new.fee_paid_at is distinct from old.fee_paid_at
     or new.eligibility_check_id is distinct from old.eligibility_check_id then
    raise exception 'not allowed';
  end if;
  if new.status <> old.status
     and not (old.status in ('draft', 'documents_needed') and new.status = 'submitted' and old.fee_paid_at is not null) then
    raise exception 'not allowed';
  end if;
  return new;
end;
$$;
create trigger guard_application_update before update on public.applications
  for each row execute function public.guard_application_update();

-- ---------------------------------------------------------------------------
-- Payments (written only by the server after verifying with Paystack)
-- ---------------------------------------------------------------------------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  applicant_id uuid not null references public.profiles on delete cascade,
  application_id uuid references public.applications on delete set null,
  reference text not null unique,
  amount bigint not null,                -- smallest currency unit (pesewas, pence, cents)
  currency text not null default 'GHS',
  status public.payment_status not null default 'pending',
  channel text,
  paid_at timestamptz,
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Documents
-- ---------------------------------------------------------------------------
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications on delete cascade,
  type public.document_type not null,
  file_path text not null,               -- `<user id>/<application id>/<file>` in the private `documents` bucket
  file_name text,
  verified boolean not null default false,
  uploaded_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Status history (written by trigger on every status change)
-- ---------------------------------------------------------------------------
create table public.status_history (
  id bigint generated always as identity primary key,
  application_id uuid not null references public.applications on delete cascade,
  from_status public.application_status,
  to_status public.application_status not null,
  changed_by uuid references public.profiles on delete set null,
  note text,
  created_at timestamptz not null default now()
);

create or replace function public.log_status_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    insert into public.status_history (application_id, from_status, to_status, changed_by)
    values (new.id, old.status, new.status, (select auth.uid()));
  end if;
  return new;
end;
$$;
create trigger log_status_change after update of status on public.applications
  for each row execute function public.log_status_change();

-- ---------------------------------------------------------------------------
-- Contact messages
-- ---------------------------------------------------------------------------
create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  subject text not null default 'general', -- general, eligibility, payment, application, other
  message text not null,
  status public.inquiry_status not null default 'new',
  assigned_to uuid references public.profiles on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Internal notes (staff only) on an application, eligibility check or message
-- ---------------------------------------------------------------------------
create table public.notes (
  id bigint generated always as identity primary key,
  application_id uuid references public.applications on delete cascade,
  eligibility_check_id uuid references public.eligibility_checks on delete cascade,
  inquiry_id uuid references public.inquiries on delete cascade,
  author_id uuid references public.profiles on delete set null,
  body text not null,
  created_at timestamptz not null default now(),
  constraint notes_one_parent check (num_nonnulls(application_id, eligibility_check_id, inquiry_id) = 1)
);

-- ---------------------------------------------------------------------------
-- Site content managed from /admin
-- ---------------------------------------------------------------------------
create table public.partner_schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_path text,                        -- in the public `site-assets` bucket
  country public.destination not null,
  city text,
  website text,
  description text,
  levels text[] not null default '{}',   -- undergraduate, postgraduate, diploma, foundation
  featured boolean not null default false,
  published boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type public.partner_type not null,
  logo_path text,
  website text,
  description text,
  published boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.credentials (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  issuer text,
  number text,
  issued_on date,
  expires_on date,
  file_path text,                        -- image or PDF in `site-assets`
  published boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- updated_at triggers
create trigger set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.eligibility_checks for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.applications for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.payments for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.inquiries for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.partner_schools for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.partners for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.credentials for each row execute function public.set_updated_at();

-- Indexes for admin filters and foreign keys
create index on public.eligibility_checks (status, created_at desc);
create index on public.eligibility_checks (assigned_to);
create index on public.eligibility_checks (profile_id);
create index on public.applications (applicant_id);
create index on public.applications (status, created_at desc);
create index on public.applications (eligibility_check_id);
create index on public.payments (applicant_id);
create index on public.payments (application_id);
create index on public.documents (application_id);
create index on public.status_history (application_id);
create index on public.status_history (changed_by);
create index on public.inquiries (status, created_at desc);
create index on public.inquiries (assigned_to);
create index on public.notes (application_id);
create index on public.notes (eligibility_check_id);
create index on public.notes (inquiry_id);
create index on public.notes (author_id);
create index on public.partner_schools (country, sort_order);

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.eligibility_checks enable row level security;
alter table public.applications enable row level security;
alter table public.payments enable row level security;
alter table public.documents enable row level security;
alter table public.status_history enable row level security;
alter table public.inquiries enable row level security;
alter table public.notes enable row level security;
alter table public.partner_schools enable row level security;
alter table public.partners enable row level security;
alter table public.credentials enable row level security;

-- profiles: applicants see and edit their own (but cannot change their role); staff see all
create policy "own profile or staff" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_staff());
create policy "update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()) and role = public.current_user_role());

-- eligibility checks: anyone can submit a new one; staff read and manage
create policy "anyone can submit eligibility" on public.eligibility_checks for insert to anon, authenticated
  with check (status = 'new' and assigned_to is null and profile_id is null);
create policy "staff read eligibility" on public.eligibility_checks for select to authenticated
  using (public.is_staff());
create policy "staff update eligibility" on public.eligibility_checks for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- applications
create policy "own applications or staff" on public.applications for select to authenticated
  using (applicant_id = (select auth.uid()) or public.is_staff());
create policy "create own draft" on public.applications for insert to authenticated
  with check (applicant_id = (select auth.uid()) and status = 'draft' and fee_paid_at is null);
create policy "edit own while open" on public.applications for update to authenticated
  using (applicant_id = (select auth.uid()) and status in ('draft', 'documents_needed'))
  with check (applicant_id = (select auth.uid()));
create policy "staff update applications" on public.applications for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- payments: read only from the browser; written by the server
create policy "own payments or staff" on public.payments for select to authenticated
  using (applicant_id = (select auth.uid()) or public.is_staff());

-- documents
create policy "own documents or staff" on public.documents for select to authenticated using (
  public.is_staff() or exists (
    select 1 from public.applications a where a.id = application_id and a.applicant_id = (select auth.uid())));
create policy "add own documents" on public.documents for insert to authenticated with check (
  verified = false and exists (
    select 1 from public.applications a where a.id = application_id and a.applicant_id = (select auth.uid())));
create policy "remove own unverified documents" on public.documents for delete to authenticated using (
  verified = false and exists (
    select 1 from public.applications a where a.id = application_id and a.applicant_id = (select auth.uid())));
create policy "staff manage documents" on public.documents for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- status history: readable by the applicant and staff; written by trigger
create policy "see own status history or staff" on public.status_history for select to authenticated using (
  public.is_staff() or exists (
    select 1 from public.applications a where a.id = application_id and a.applicant_id = (select auth.uid())));

-- contact messages: anyone can send; staff read and manage
create policy "anyone can send a message" on public.inquiries for insert to anon, authenticated
  with check (status = 'new' and assigned_to is null);
create policy "staff read messages" on public.inquiries for select to authenticated
  using (public.is_staff());
create policy "staff update messages" on public.inquiries for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- notes: staff only
create policy "staff only notes" on public.notes for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- site content: public reads published rows; staff manage everything
create policy "read published schools" on public.partner_schools for select to anon, authenticated
  using (published or public.is_staff());
create policy "staff manage schools" on public.partner_schools for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "read published partners" on public.partners for select to anon, authenticated
  using (published or public.is_staff());
create policy "staff manage partners" on public.partners for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "read published credentials" on public.credentials for select to anon, authenticated
  using (published or public.is_staff());
create policy "staff manage credentials" on public.credentials for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------
-- Private applicant documents: `<user id>/<application id>/<file>`
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png']);

create policy "applicants upload to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "applicants read own files, staff read all" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_staff()));
create policy "applicants delete own files" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Public site assets (partner logos, certificates). Anyone can view by URL; only staff upload.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-assets', 'site-assets', true, 5242880,
        array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'application/pdf']);

create policy "staff upload site assets" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-assets' and public.is_staff());
create policy "staff update site assets" on storage.objects for update to authenticated
  using (bucket_id = 'site-assets' and public.is_staff());
create policy "staff delete site assets" on storage.objects for delete to authenticated
  using (bucket_id = 'site-assets' and public.is_staff());
