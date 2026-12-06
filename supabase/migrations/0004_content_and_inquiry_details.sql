-- Study details on contact messages, plus testimonials and blog posts managed from the admin.

-- ---------------------------------------------------------------------------
-- Contact form: what the student wants to study (all optional)
-- ---------------------------------------------------------------------------
alter table public.inquiries
  add column current_location text,
  add column destination public.destination,          -- null = not sure yet
  add column study_level text,                        -- foundation, undergraduate, top_up, postgraduate, phd
  add column program text,
  add column university text,
  add column funding text;                            -- self, family, sponsor, loan, scholarship, not_sure

-- ---------------------------------------------------------------------------
-- Testimonials
-- ---------------------------------------------------------------------------
create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  photo_path text,                       -- in the public `site-assets` bucket
  destination public.destination,
  university text,
  course text,
  quote text not null,
  rating smallint check (rating between 1 and 5),
  published boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Blog posts
-- ---------------------------------------------------------------------------
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  excerpt text,
  body text not null default '',         -- Markdown
  cover_path text,                       -- in `site-assets`
  author text,
  tags text[] not null default '{}',
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at before update on public.testimonials for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.posts for each row execute function public.set_updated_at();

create index on public.testimonials (published, sort_order);
create index on public.posts (published, published_at desc);

alter table public.testimonials enable row level security;
alter table public.posts enable row level security;

create policy "read published testimonials" on public.testimonials for select to anon, authenticated
  using (published or public.is_staff());
create policy "staff manage testimonials" on public.testimonials for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "read published posts" on public.posts for select to anon, authenticated
  using ((published and published_at <= now()) or public.is_staff());
create policy "staff manage posts" on public.posts for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- Grants (this project does not grant new tables to API roles automatically)
grant select on public.testimonials, public.posts to anon;
grant select, insert, update, delete on public.testimonials, public.posts to authenticated;
grant all on public.testimonials, public.posts to service_role;
