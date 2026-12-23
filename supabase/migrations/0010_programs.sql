-- Top programmes on the home page, managed from the admin (were hard-coded in src/lib/programs.ts).
-- `subject` and `level` use the eligibility check's values so each card pre-fills the form.

create table public.programs (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 80),
  level_label text not null check (char_length(level_label) between 2 and 40),
  subject text not null,
  level text not null,
  description text not null default '' check (char_length(description) <= 300),
  icon text not null default 'graduation',
  published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at before update on public.programs for each row execute function public.set_updated_at();
create index on public.programs (published, sort_order);

alter table public.programs enable row level security;

create policy "read published programs" on public.programs for select to anon, authenticated
  using (published or public.has_permission('content.manage'));
create policy "staff manage programs" on public.programs for all to authenticated
  using (public.has_permission('content.manage')) with check (public.has_permission('content.manage'));

grant select on public.programs to anon;
grant select, insert, update, delete on public.programs to authenticated;
grant all on public.programs to service_role;

insert into public.programs (title, level_label, subject, level, description, icon, sort_order) values
  ('MBA', 'Master''s', 'business', 'postgraduate', 'For graduates with work experience who want to move into management and leadership.', 'briefcase', 10),
  ('Computer Science & Data Science', 'Master''s', 'computing', 'postgraduate', 'Software, data analytics, AI and machine learning, including conversion courses for non-IT graduates.', 'laptop', 20),
  ('Public Health & Healthcare Management', 'Master''s', 'health', 'postgraduate', 'Lead health services, programmes and policy, with options for health and non-health graduates.', 'heart', 30),
  ('Nursing', 'Bachelor''s', 'health', 'undergraduate', 'Train as a nurse with hands-on clinical placements in hospitals and the community.', 'stethoscope', 40),
  ('Project Management', 'Master''s', 'business', 'postgraduate', 'Plan and deliver projects in any industry. Open to graduates from most backgrounds.', 'clipboard', 50),
  ('Cyber Security', 'Master''s', 'computing', 'postgraduate', 'Protect networks, systems and data, with practical labs and industry-recognised skills.', 'shield', 60),
  ('Engineering', 'Bachelor''s & Master''s', 'engineering', 'undergraduate', 'Civil, mechanical, electrical and more, with strong options in Germany, Canada and Australia.', 'cog', 70),
  ('Accounting & Finance', 'Bachelor''s & Master''s', 'business', 'undergraduate', 'Build a career in accounting, banking or financial analysis, often with professional accreditation.', 'calculator', 80);
