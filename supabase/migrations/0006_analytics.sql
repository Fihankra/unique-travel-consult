-- First-party, cookie-free visitor analytics and security logging. Rows are written by the
-- server (secret key); only staff can read them. IP addresses are kept for security and are
-- removed by prune_analytics(): page-view IPs after 30 days, security events after 90 days.

create table public.page_views (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  path text not null check (char_length(path) between 1 and 300),
  referrer_host text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  country text,            -- ISO 3166-1 alpha-2, from the hosting provider
  city text,
  device text,             -- mobile, tablet, desktop
  browser text,
  os text,
  ip text,                 -- cleared after 30 days
  user_agent text,
  visitor_hash text not null   -- sha256(salt, day, ip, user agent): counts daily visitors
);

create index on public.page_views (created_at desc);
create index on public.page_views (visitor_hash, created_at);
create index on public.page_views (ip, created_at desc);

-- Suspicious requests seen by the proxy and server actions.
create table public.security_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null,      -- scanner_probe, injection_attempt, bad_bot, failed_login, spam_blocked
  blocked boolean not null default false,
  ip text,
  country text,
  method text,
  path text,
  user_agent text,
  detail text
);
create index on public.security_events (created_at desc);
create index on public.security_events (ip, created_at desc);
alter table public.security_events enable row level security;
create policy "staff read security events" on public.security_events for select to authenticated
  using (public.is_staff());
grant select on public.security_events to authenticated;
grant all on public.security_events to service_role;
grant usage, select on sequence public.security_events_id_seq to service_role;

-- Retention: called now and then by the tracking endpoint.
create or replace function public.prune_analytics() returns void
language sql security definer set search_path = '' as $$
  update public.page_views set ip = null, user_agent = null where ip is not null and created_at < now() - interval '30 days';
  delete from public.security_events where created_at < now() - interval '90 days';
$$;
revoke execute on function public.prune_analytics() from public, anon, authenticated;
grant execute on function public.prune_analytics() to service_role;

alter table public.page_views enable row level security;
create policy "staff read page views" on public.page_views for select to authenticated
  using (public.is_staff());

grant select on public.page_views to authenticated;
grant all on public.page_views to service_role;
grant usage, select on sequence public.page_views_id_seq to service_role;

-- One call returns everything the analytics page shows, for the last p_days days (UTC),
-- plus the same totals for the period before it so the page can show change.
create or replace function public.analytics_report(p_days int default 30)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  d int := least(greatest(coalesce(p_days, 30), 1), 365);
  since timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc' - make_interval(days => d - 1);
  prev_since timestamptz := since - make_interval(days => d);
  result jsonb;
begin
  if not public.is_staff() then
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
    'security', jsonb_build_object(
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
    )
  ) into result;

  return result;
end;
$$;

revoke execute on function public.analytics_report(int) from public, anon;
grant execute on function public.analytics_report(int) to authenticated, service_role;
