-- Student portal.
-- An admin or consultant approves a lead: the student gets an account (invite link), an
-- application with an assigned consultant, and a document checklist copied from the
-- admin-managed defaults. Students upload files against each checklist item, follow their
-- progress (application status) and message their consultant. Payment comes later.

-- ---------------------------------------------------------------------------
-- Permissions for the new Students area
-- ---------------------------------------------------------------------------
update public.staff_roles set permissions = array(select distinct unnest(permissions || '{students.view,students.manage}'))
  where name = 'Travel consultant';
update public.staff_roles set permissions = array(select distinct unnest(permissions || '{students.view}'))
  where name = 'Student assistant';

-- ---------------------------------------------------------------------------
-- Applications: consultant, approval and read markers for messages
-- ---------------------------------------------------------------------------
alter table public.applications
  add column consultant_id uuid references public.profiles on delete set null,
  add column approved_at timestamptz,
  add column approved_by uuid references public.profiles on delete set null,
  add column student_last_read_at timestamptz,
  add column staff_last_read_at timestamptz;
create index on public.applications (consultant_id);
create index on public.applications (approved_by);
create unique index applications_one_per_lead on public.applications (eligibility_check_id) where eligibility_check_id is not null;

-- Students can't change who handles them or approval details (status rules stay as before).
create or replace function public.guard_application_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.role()) = 'service_role' or public.is_staff() then
    return new;
  end if;
  if new.applicant_id <> old.applicant_id
     or new.fee_paid_at is distinct from old.fee_paid_at
     or new.eligibility_check_id is distinct from old.eligibility_check_id
     or new.consultant_id is distinct from old.consultant_id
     or new.approved_at is distinct from old.approved_at
     or new.approved_by is distinct from old.approved_by
     or new.staff_last_read_at is distinct from old.staff_last_read_at then
    raise exception 'not allowed';
  end if;
  if new.status <> old.status
     and not (old.status in ('draft', 'documents_needed') and new.status = 'submitted' and old.fee_paid_at is not null) then
    raise exception 'not allowed';
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Document checklist
-- ---------------------------------------------------------------------------
-- Defaults copied to each new student (admins edit these on the Documents page).
create table public.document_templates (
  id uuid primary key default gen_random_uuid(),
  label text not null check (length(btrim(label)) between 1 and 80),
  description text check (length(description) <= 300),
  required boolean not null default true,
  sort int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.document_templates (label, description, required, sort) values
  ('CV', 'Your up-to-date CV or résumé.', true, 10),
  ('Academic transcripts', 'Transcripts for your most recent qualification (all pages).', true, 20),
  ('Certificates', 'Certificates for your qualifications, e.g. WASSCE, diploma or degree.', true, 30),
  ('Passport bio page', 'A clear scan or photo of the page with your photo and details.', true, 40),
  ('Passport photo', 'A recent passport-style photo on a plain background.', true, 50),
  ('English test result', 'IELTS, TOEFL, PTE or Duolingo result, if you have one.', false, 60),
  ('Reference letters', 'From a lecturer, teacher or employer.', false, 70),
  ('Personal statement', 'Your statement, if you have written one. We can help with it.', false, 80);

create type public.document_request_status as enum ('pending', 'submitted', 'approved', 'rejected');

-- What each student has been asked for.
create table public.document_requests (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications on delete cascade,
  label text not null check (length(btrim(label)) between 1 and 80),
  description text check (length(description) <= 300),
  required boolean not null default true,
  status public.document_request_status not null default 'pending',
  review_note text check (length(review_note) <= 500),
  reviewed_by uuid references public.profiles on delete set null,
  reviewed_at timestamptz,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.document_requests (application_id, sort);
create index on public.document_requests (reviewed_by);
create trigger set_updated_at before update on public.document_requests for each row execute function public.set_updated_at();

-- Files now belong to a checklist item; the old fixed type is optional.
alter table public.documents
  alter column type drop not null,
  add column request_id uuid references public.document_requests on delete cascade,
  add column file_size bigint check (file_size >= 0),
  add column mime_type text,
  add column uploaded_by uuid references public.profiles on delete set null default auth.uid();
create index on public.documents (request_id);
create index on public.documents (uploaded_by);

-- Adding a file marks its item as waiting for review; removing the last file resets it.
create or replace function public.sync_document_request() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' and new.request_id is not null then
    update public.document_requests set status = 'submitted'
      where id = new.request_id and status in ('pending', 'rejected');
  elsif tg_op = 'DELETE' and old.request_id is not null then
    update public.document_requests set status = 'pending'
      where id = old.request_id and status = 'submitted'
        and not exists (select 1 from public.documents where request_id = old.request_id);
  end if;
  return null;
end;
$$;
create trigger sync_document_request after insert or delete on public.documents
  for each row execute function public.sync_document_request();

-- ---------------------------------------------------------------------------
-- Messages between a student and the team
-- ---------------------------------------------------------------------------
create table public.application_messages (
  id bigint generated always as identity primary key,
  application_id uuid not null references public.applications on delete cascade,
  sender_id uuid references public.profiles on delete set null,
  sender_name text,
  from_staff boolean not null default false,
  body text not null check (length(btrim(body)) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index on public.application_messages (application_id, created_at);
create index on public.application_messages (sender_id);

-- The sender is always the signed-in person; the database fills in who and which side.
create or replace function public.stamp_application_message() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.role()) <> 'service_role' then
    new.sender_id := (select auth.uid());
    new.from_staff := public.is_staff();
  end if;
  select coalesce(nullif(concat_ws(' ', first_name, surname), ''), email, 'Unique Travel Consult')
    into new.sender_name from public.profiles where id = new.sender_id;
  new.created_at := now();
  return new;
end;
$$;
create trigger stamp_application_message before insert on public.application_messages
  for each row execute function public.stamp_application_message();

-- Opening the conversation marks it read for that side.
create or replace function public.mark_messages_read(p_application uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.applications where id = p_application and applicant_id = (select auth.uid())) then
    update public.applications set student_last_read_at = now() where id = p_application;
  elsif public.has_permission('students.view') then
    update public.applications set staff_last_read_at = now() where id = p_application;
  end if;
end;
$$;

-- Students can't read staff profiles; this gives them their own consultant's contact details.
create or replace function public.my_consultant(p_application uuid)
returns table (first_name text, surname text, email text, phone text)
language sql stable security definer set search_path = '' as $$
  select p.first_name, p.surname, p.email, p.phone
  from public.applications a join public.profiles p on p.id = a.consultant_id
  where a.id = p_application and a.applicant_id = (select auth.uid());
$$;

revoke execute on function public.mark_messages_read(uuid), public.my_consultant(uuid) from public, anon;
grant execute on function public.mark_messages_read(uuid), public.my_consultant(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Policies
-- ---------------------------------------------------------------------------
-- Applications
drop policy "own applications or staff" on public.applications;
drop policy "staff update applications" on public.applications;
create policy "own applications or staff" on public.applications for select to authenticated
  using (applicant_id = (select auth.uid()) or public.has_permission('students.view'));
create policy "staff create applications" on public.applications for insert to authenticated
  with check (public.has_permission('students.manage'));
create policy "staff update applications" on public.applications for update to authenticated
  using (public.has_permission('students.manage')) with check (public.has_permission('students.manage'));

drop policy "see own status history or staff" on public.status_history;
create policy "see own status history or staff" on public.status_history for select to authenticated using (
  public.has_permission('students.view') or exists (
    select 1 from public.applications a where a.id = application_id and a.applicant_id = (select auth.uid())));

-- Checklist defaults
alter table public.document_templates enable row level security;
create policy "staff read document templates" on public.document_templates for select to authenticated using (public.is_staff());
create policy "admins manage document templates" on public.document_templates for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Checklist items
alter table public.document_requests enable row level security;
create policy "own requests or staff" on public.document_requests for select to authenticated using (
  public.has_permission('students.view') or exists (
    select 1 from public.applications a where a.id = application_id and a.applicant_id = (select auth.uid())));
create policy "staff manage requests" on public.document_requests for all to authenticated
  using (public.has_permission('students.manage')) with check (public.has_permission('students.manage'));

-- Files
drop policy "own documents or staff" on public.documents;
drop policy "add own documents" on public.documents;
drop policy "remove own unverified documents" on public.documents;
drop policy "staff manage documents" on public.documents;
create policy "own documents or staff" on public.documents for select to authenticated using (
  public.has_permission('students.view') or exists (
    select 1 from public.applications a where a.id = application_id and a.applicant_id = (select auth.uid())));
create policy "students add own documents" on public.documents for insert to authenticated with check (
  verified = false
  and file_path like (select auth.uid())::text || '/%'
  and exists (
    select 1 from public.document_requests r join public.applications a on a.id = r.application_id
    where r.id = request_id and a.id = application_id and a.applicant_id = (select auth.uid()) and r.status <> 'approved'));
create policy "students remove own documents before approval" on public.documents for delete to authenticated using (
  exists (
    select 1 from public.document_requests r join public.applications a on a.id = r.application_id
    where r.id = request_id and a.id = application_id and a.applicant_id = (select auth.uid()) and r.status <> 'approved'));
create policy "staff add documents" on public.documents for insert to authenticated
  with check (public.has_permission('students.manage'));
create policy "staff manage documents" on public.documents for update to authenticated
  using (public.has_permission('students.manage')) with check (public.has_permission('students.manage'));
create policy "staff remove documents" on public.documents for delete to authenticated
  using (public.has_permission('students.manage'));

-- Messages
alter table public.application_messages enable row level security;
create policy "own messages or staff" on public.application_messages for select to authenticated using (
  public.has_permission('students.view') or exists (
    select 1 from public.applications a where a.id = application_id and a.applicant_id = (select auth.uid())));
create policy "students write to own application" on public.application_messages for insert to authenticated with check (
  exists (select 1 from public.applications a where a.id = application_id and a.applicant_id = (select auth.uid())));
create policy "staff write to students" on public.application_messages for insert to authenticated
  with check (public.has_permission('students.manage'));

-- Team notes on applications follow the Students permissions.
drop policy "staff read notes" on public.notes;
drop policy "staff add notes" on public.notes;
create policy "staff read notes" on public.notes for select to authenticated using (
  (eligibility_check_id is not null and public.has_permission('leads.view'))
  or (inquiry_id is not null and public.has_permission('messages.view'))
  or (application_id is not null and public.has_permission('students.view'))
);
create policy "staff add notes" on public.notes for insert to authenticated with check (
  author_id = (select auth.uid()) and (
    (eligibility_check_id is not null and public.has_permission('leads.manage'))
    or (inquiry_id is not null and public.has_permission('messages.manage'))
    or (application_id is not null and public.has_permission('students.manage'))
  )
);

-- Storage: students keep their files in <their id>/...; staff with Students access read them.
drop policy "applicants read own files, staff read all" on storage.objects;
create policy "applicants read own files, staff read all" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.has_permission('students.view')));
create policy "staff upload student files" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and public.has_permission('students.manage'));
create policy "staff delete student files" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and public.has_permission('students.manage'));

-- Grants
grant select, insert, update, delete on public.document_templates, public.document_requests, public.application_messages to authenticated;
grant all on public.document_templates, public.document_requests, public.application_messages to service_role;
grant usage, select on sequence public.application_messages_id_seq to authenticated, service_role;
