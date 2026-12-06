-- Unique Travel Consult: initial schema
-- Run in Supabase SQL editor or with `supabase db push`.

create type public.user_role as enum ('applicant', 'counsellor', 'admin');
create type public.application_status as enum (
  'draft', 'submitted', 'under_review', 'documents_needed',
  'applied_to_school', 'offer_received', 'visa_stage', 'completed', 'withdrawn'
);
create type public.destination as enum ('usa', 'canada', 'australia', 'uk');
create type public.document_type as enum (
  'academic_certificate', 'recommendation_lecturer', 'recommendation_employer',
  'passport', 'transcript', 'cv', 'personal_statement', 'proof_of_funds'
);

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role public.user_role not null default 'applicant',
  full_name text,
  email text,
  phone text,
  whatsapp text,
  created_at timestamptz not null default now()
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  applicant_id uuid not null references public.profiles on delete cascade,
  status public.application_status not null default 'draft',
  -- personal
  date_of_birth date,
  gender text,
  nationality text,
  address text,
  passport_number text,
  passport_expiry date,
  -- education
  highest_qualification text,          -- degree, DBE, WASSCE, other
  institution text,
  graduation_year int,
  grades text,
  wassce_english_grade text,           -- must be C6 or better
  -- study plans
  destination public.destination,
  study_level text,                    -- undergraduate, postgraduate, diploma
  course text,
  preferred_intake text,
  budget text,
  needs_statement_help boolean not null default false,
  consent_given_at timestamptz,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications on delete cascade,
  type public.document_type not null,
  file_path text not null,             -- path inside the private `documents` bucket
  file_name text,
  verified boolean not null default false,
  uploaded_at timestamptz not null default now()
);

create table public.status_history (
  id bigint generated always as identity primary key,
  application_id uuid not null references public.applications on delete cascade,
  from_status public.application_status,
  to_status public.application_status not null,
  changed_by uuid references public.profiles,
  note text,
  created_at timestamptz not null default now()
);

create table public.notes (
  id bigint generated always as identity primary key,
  application_id uuid not null references public.applications on delete cascade,
  author_id uuid references public.profiles,
  body text not null,
  created_at timestamptz not null default now()
);

create table public.inquiries (
  id bigint generated always as identity primary key,
  name text not null,
  email text,
  phone text,
  destination public.destination,
  message text,
  source text not null default 'contact', -- contact | consultation
  created_at timestamptz not null default now()
);

-- Helper: is the current user staff?
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('counsellor', 'admin'));
$$;

-- Create a profile on sign-up
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row level security
alter table public.profiles enable row level security;
alter table public.applications enable row level security;
alter table public.documents enable row level security;
alter table public.status_history enable row level security;
alter table public.notes enable row level security;
alter table public.inquiries enable row level security;

create policy "own profile or staff" on public.profiles for select using (id = auth.uid() or public.is_staff());
create policy "update own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid() and role = 'applicant');

create policy "own applications or staff" on public.applications for select using (applicant_id = auth.uid() or public.is_staff());
create policy "create own application" on public.applications for insert with check (applicant_id = auth.uid());
create policy "edit own draft" on public.applications for update using (applicant_id = auth.uid() and status in ('draft', 'documents_needed'));
create policy "staff update applications" on public.applications for update using (public.is_staff());

create policy "own documents or staff" on public.documents for select using (
  public.is_staff() or exists (select 1 from public.applications a where a.id = application_id and a.applicant_id = auth.uid()));
create policy "add own documents" on public.documents for insert with check (
  exists (select 1 from public.applications a where a.id = application_id and a.applicant_id = auth.uid()));
create policy "remove own documents" on public.documents for delete using (
  exists (select 1 from public.applications a where a.id = application_id and a.applicant_id = auth.uid()));

create policy "see own status history or staff" on public.status_history for select using (
  public.is_staff() or exists (select 1 from public.applications a where a.id = application_id and a.applicant_id = auth.uid()));
create policy "staff write status history" on public.status_history for insert with check (public.is_staff());

create policy "staff only notes" on public.notes for all using (public.is_staff()) with check (public.is_staff());

create policy "anyone can send an inquiry" on public.inquiries for insert with check (true);
create policy "staff read inquiries" on public.inquiries for select using (public.is_staff());

-- Private storage bucket. Files are stored as `<user id>/<application id>/<file>`.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png']);

create policy "applicants upload to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "applicants read own files, staff read all" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff()));
create policy "applicants delete own files" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
