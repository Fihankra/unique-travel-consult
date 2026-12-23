-- Staff roles and permissions.
-- A staff member is a profile with a staff role. The built-in Admin role (key = 'admin') can do
-- everything, including managing the team and roles; there must always be at least one admin.
-- Other roles (Travel consultant, Student assistant, ...) are created by admins and carry a list
-- of permissions. profiles.role is kept in step for older code: admin / counsellor / applicant.

create table public.staff_roles (
  id uuid primary key default gen_random_uuid(),
  key text unique check (key is null or key = 'admin'),
  name text not null unique check (length(btrim(name)) between 1 and 60),
  description text check (length(description) <= 300),
  permissions text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column staff_role_id uuid references public.staff_roles on delete restrict;
create index on public.profiles (staff_role_id);

insert into public.staff_roles (key, name, description, permissions) values
  ('admin', 'Admin', 'Full access, including the team and roles.', '{}'),
  (null, 'Travel consultant', 'Handles leads and messages from start to finish.',
    '{leads.view,leads.manage,messages.view,messages.manage,analytics.view}'),
  (null, 'Student assistant', 'Reads leads and answers messages.',
    '{leads.view,messages.view,messages.manage}');

update public.profiles set staff_role_id = (select id from public.staff_roles where key = 'admin') where role = 'admin';
update public.profiles set staff_role_id = (select id from public.staff_roles where name = 'Travel consultant') where role = 'counsellor';

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and staff_role_id is not null
  );
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p join public.staff_roles r on r.id = p.staff_role_id
    where p.id = (select auth.uid()) and r.key = 'admin'
  );
$$;

create or replace function public.has_permission(p_permission text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p join public.staff_roles r on r.id = p.staff_role_id
    where p.id = (select auth.uid()) and (r.key = 'admin' or p_permission = any (r.permissions))
  );
$$;

create or replace function public.current_staff_role_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select staff_role_id from public.profiles where id = (select auth.uid());
$$;

revoke execute on function public.is_admin(), public.has_permission(text), public.current_staff_role_id() from public;
grant execute on function public.is_admin(), public.has_permission(text), public.current_staff_role_id() to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Safeguards
-- ---------------------------------------------------------------------------
-- Keep profiles.role in step with the staff role.
create or replace function public.sync_profile_role() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.staff_role_id is null then
    new.role := 'applicant';
  elsif exists (select 1 from public.staff_roles where id = new.staff_role_id and key = 'admin') then
    new.role := 'admin';
  else
    new.role := 'counsellor';
  end if;
  return new;
end;
$$;
create trigger sync_profile_role before insert or update of staff_role_id, role on public.profiles
  for each row execute function public.sync_profile_role();

-- Never leave the team without an admin (covers role changes, removal and deleted accounts).
create or replace function public.keep_one_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  admin_role uuid;
begin
  -- Lock the admin role row so two admins can't remove each other at the same moment.
  select id into admin_role from public.staff_roles where key = 'admin' for update;
  if old.staff_role_id is distinct from admin_role then
    return coalesce(new, old);
  end if;
  if tg_op = 'UPDATE' and new.staff_role_id is not distinct from admin_role then
    return new;
  end if;
  if not exists (select 1 from public.profiles where staff_role_id = admin_role and id <> old.id) then
    raise exception 'There must always be at least one admin.' using errcode = 'P0001', hint = 'last_admin';
  end if;
  return coalesce(new, old);
end;
$$;
create trigger keep_one_admin before update of staff_role_id or delete on public.profiles
  for each row execute function public.keep_one_admin();

-- The built-in Admin role can't be renamed, re-keyed or deleted.
create or replace function public.guard_staff_roles() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if old.key = 'admin' then
      raise exception 'The Admin role cannot be deleted.' using errcode = 'P0001', hint = 'admin_role';
    end if;
    return old;
  end if;
  if old.key = 'admin' and (new.key is distinct from old.key or new.name <> old.name) then
    raise exception 'The Admin role cannot be renamed.' using errcode = 'P0001', hint = 'admin_role';
  end if;
  if new.key is distinct from old.key then
    raise exception 'Only the built-in Admin role has a key.' using errcode = 'P0001';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
create trigger guard_staff_roles before update or delete on public.staff_roles
  for each row execute function public.guard_staff_roles();

-- ---------------------------------------------------------------------------
-- Policies
-- ---------------------------------------------------------------------------
alter table public.staff_roles enable row level security;
create policy "staff read roles" on public.staff_roles for select to authenticated using (public.is_staff());
create policy "admins add roles" on public.staff_roles for insert to authenticated
  with check (public.is_admin() and key is null);
create policy "admins edit roles" on public.staff_roles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "admins delete roles" on public.staff_roles for delete to authenticated
  using (public.is_admin() and key is null);
grant select, insert, update, delete on public.staff_roles to authenticated;
grant all on public.staff_roles to service_role;

-- Profiles: people can edit their own details but never their own role; admins set roles.
drop policy "update own profile" on public.profiles;
create policy "update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (
    id = (select auth.uid())
    and staff_role_id is not distinct from public.current_staff_role_id()
    and role = public.current_user_role()
  );
create policy "admins update profiles" on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Leads
drop policy "staff read eligibility" on public.eligibility_checks;
drop policy "staff update eligibility" on public.eligibility_checks;
create policy "staff read eligibility" on public.eligibility_checks for select to authenticated
  using (public.has_permission('leads.view'));
create policy "staff update eligibility" on public.eligibility_checks for update to authenticated
  using (public.has_permission('leads.manage')) with check (public.has_permission('leads.manage'));

-- Messages
drop policy "staff read messages" on public.inquiries;
drop policy "staff update messages" on public.inquiries;
create policy "staff read messages" on public.inquiries for select to authenticated
  using (public.has_permission('messages.view'));
create policy "staff update messages" on public.inquiries for update to authenticated
  using (public.has_permission('messages.manage')) with check (public.has_permission('messages.manage'));

-- Notes follow the record they belong to: reading needs view, writing needs manage.
drop policy "staff only notes" on public.notes;
create policy "staff read notes" on public.notes for select to authenticated using (
  (eligibility_check_id is not null and public.has_permission('leads.view'))
  or (inquiry_id is not null and public.has_permission('messages.view'))
  or (application_id is not null and public.is_staff())
);
create policy "staff add notes" on public.notes for insert to authenticated with check (
  author_id = (select auth.uid()) and (
    (eligibility_check_id is not null and public.has_permission('leads.manage'))
    or (inquiry_id is not null and public.has_permission('messages.manage'))
    or (application_id is not null and public.is_staff())
  )
);
create policy "authors or admins edit notes" on public.notes for update to authenticated
  using (author_id = (select auth.uid()) or public.is_admin())
  with check (author_id = (select auth.uid()) or public.is_admin());
create policy "authors or admins delete notes" on public.notes for delete to authenticated
  using (author_id = (select auth.uid()) or public.is_admin());

-- Analytics and security
drop policy "staff read page views" on public.page_views;
create policy "staff read page views" on public.page_views for select to authenticated
  using (public.has_permission('analytics.view'));
drop policy "staff read security events" on public.security_events;
create policy "staff read security events" on public.security_events for select to authenticated
  using (public.has_permission('security.view'));

-- Site content
drop policy "staff manage schools" on public.partner_schools;
create policy "staff manage schools" on public.partner_schools for all to authenticated
  using (public.has_permission('content.manage')) with check (public.has_permission('content.manage'));
drop policy "staff manage partners" on public.partners;
create policy "staff manage partners" on public.partners for all to authenticated
  using (public.has_permission('content.manage')) with check (public.has_permission('content.manage'));
drop policy "staff manage credentials" on public.credentials;
create policy "staff manage credentials" on public.credentials for all to authenticated
  using (public.has_permission('content.manage')) with check (public.has_permission('content.manage'));
drop policy "staff manage testimonials" on public.testimonials;
create policy "staff manage testimonials" on public.testimonials for all to authenticated
  using (public.has_permission('content.manage')) with check (public.has_permission('content.manage'));
drop policy "staff manage posts" on public.posts;
create policy "staff manage posts" on public.posts for all to authenticated
  using (public.has_permission('content.manage')) with check (public.has_permission('content.manage'));

drop policy "staff upload site assets" on storage.objects;
drop policy "staff update site assets" on storage.objects;
drop policy "staff delete site assets" on storage.objects;
create policy "staff upload site assets" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-assets' and public.has_permission('content.manage'));
create policy "staff update site assets" on storage.objects for update to authenticated
  using (bucket_id = 'site-assets' and public.has_permission('content.manage'));
create policy "staff delete site assets" on storage.objects for delete to authenticated
  using (bucket_id = 'site-assets' and public.has_permission('content.manage'));

-- Analytics report: needs analytics.view; the security section needs security.view.
create or replace function public.analytics_report(p_days int default 30)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  d int := least(greatest(coalesce(p_days, 30), 1), 365);
  since timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc' - make_interval(days => d - 1);
  prev_since timestamptz := since - make_interval(days => d);
  result jsonb;
begin
  if not public.has_permission('analytics.view') then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  with v as (select * from public.page_views where created_at >= since),
  pv as (select * from public.page_views where created_at >= prev_since and created_at < since),
  daily as (
    select g::date as day,
           count(v.id) as views,
           count(distinct v.visitor_hash) as visitors
    from generate_series(since, date_trunc('day', now() at time zone 'utc') at time zone 'utc', interval '1 day') g
    left join v on v.created_at >= g and v.created_at < g + interval '1 day'
    group by g order by g
  )
  select jsonb_build_object(
    'days', d,
    'since', since,
    'totals', jsonb_build_object(
      'views', (select count(*) from v),
      'visitors', (select count(distinct (visitor_hash, (created_at at time zone 'utc')::date)) from v),
      'eligibility', (select count(*) from public.eligibility_checks where created_at >= since),
      'messages', (select count(*) from public.inquiries where created_at >= since)
    ),
    'previous', jsonb_build_object(
      'views', (select count(*) from pv),
      'visitors', (select count(distinct (visitor_hash, (created_at at time zone 'utc')::date)) from pv),
      'eligibility', (select count(*) from public.eligibility_checks where created_at >= prev_since and created_at < since),
      'messages', (select count(*) from public.inquiries where created_at >= prev_since and created_at < since)
    ),
    'live', (select count(distinct visitor_hash) from public.page_views where created_at >= now() - interval '5 minutes'),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object('day', day, 'views', views, 'visitors', visitors) order by day), '[]') from daily),
    'pages', (select coalesce(jsonb_agg(x), '[]') from (
      select path as label, count(*) as views, count(distinct visitor_hash) as visitors from v group by path order by 2 desc limit 10) x),
    'referrers', (select coalesce(jsonb_agg(x), '[]') from (
      select coalesce(referrer_host, 'Direct / none') as label, count(*) as views, count(distinct visitor_hash) as visitors from v group by 1 order by 2 desc limit 10) x),
    'campaigns', (select coalesce(jsonb_agg(x), '[]') from (
      select concat_ws(' / ', utm_source, utm_medium, utm_campaign) as label, count(*) as views, count(distinct visitor_hash) as visitors
      from v where utm_source is not null or utm_campaign is not null group by 1 order by 2 desc limit 10) x),
    'countries', (select coalesce(jsonb_agg(x), '[]') from (
      select coalesce(country, '??') as label, count(*) as views, count(distinct visitor_hash) as visitors from v group by 1 order by 3 desc limit 10) x),
    'devices', (select coalesce(jsonb_agg(x), '[]') from (
      select coalesce(device, 'Unknown') as label, count(*) as views, count(distinct visitor_hash) as visitors from v group by 1 order by 3 desc) x),
    'browsers', (select coalesce(jsonb_agg(x), '[]') from (
      select coalesce(browser, 'Other') as label, count(*) as views, count(distinct visitor_hash) as visitors from v group by 1 order by 3 desc limit 8) x),
    'os', (select coalesce(jsonb_agg(x), '[]') from (
      select coalesce(os, 'Other') as label, count(*) as views, count(distinct visitor_hash) as visitors from v group by 1 order by 3 desc limit 8) x)
    ,
    -- Visitor IPs and attack records need their own permission.
    'security', case when public.has_permission('security.view') then jsonb_build_object(
      'total', (select count(*) from public.security_events where created_at >= since),
      'blocked', (select count(*) from public.security_events where created_at >= since and blocked),
      'by_kind', (select coalesce(jsonb_agg(x), '[]') from (
        select kind as label, count(*) as events, count(distinct ip) as ips from public.security_events
        where created_at >= since group by kind order by 2 desc) x),
      'recent', (select coalesce(jsonb_agg(x), '[]') from (
        select created_at, kind, blocked, ip, country, method, path, user_agent, detail from public.security_events
        where created_at >= since order by created_at desc limit 50) x),
      -- Busiest IPs across page views and security events, with their worst hour.
      'ips', (select coalesce(jsonb_agg(x), '[]') from (
        with hits as (
          select ip, created_at, country, user_agent, browser, false as suspicious from public.page_views where created_at >= since and ip is not null
          union all
          select ip, created_at, country, user_agent, null, true from public.security_events where created_at >= since and ip is not null
        ), per_hour as (
          select ip, date_trunc('hour', created_at) as h, count(*) as n from hits group by 1, 2
        )
        select h.ip,
               count(*) as requests,
               count(*) filter (where h.suspicious) as suspicious,
               (select max(n) from per_hour p where p.ip = h.ip) as peak_hour,
               max(h.created_at) as last_seen,
               (array_agg(h.country order by h.created_at desc) filter (where h.country is not null))[1] as country,
               (array_agg(h.browser order by h.created_at desc) filter (where h.browser is not null))[1] as browser,
               (array_agg(h.user_agent order by h.created_at desc) filter (where h.user_agent is not null))[1] as user_agent
        from hits h group by h.ip
        order by count(*) filter (where h.suspicious) desc, count(*) desc limit 25) x)
    ) end
  ) into result;

  return result;
end;
$$;
