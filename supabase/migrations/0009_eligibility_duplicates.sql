-- One eligibility check per person.
-- A second check with the same email address or phone/WhatsApp number is refused and the student
-- is told they've already applied. Connections (IP addresses) are not used to refuse checks:
-- mobile networks put many people behind one address. A salted hash of the connection is kept so
-- the team can spot one connection sending many checks.

alter table public.eligibility_checks
  add column ip_hash text check (ip_hash ~ '^[0-9a-f]{32}$'),
  add column email_key text generated always as (lower(btrim(email))) stored,
  -- Last 9 digits: the same number written as 0544…, +233 544… or 00233 544… matches.
  add column phone_key text generated always as (nullif(right(regexp_replace(phone, '\D', '', 'g'), 9), '')) stored,
  add column whatsapp_key text generated always as (nullif(right(regexp_replace(coalesce(whatsapp, ''), '\D', '', 'g'), 9), '')) stored;

-- Database backstop for two submissions racing each other.
create unique index eligibility_checks_one_per_email on public.eligibility_checks (email_key);
create index on public.eligibility_checks (phone_key);
create index on public.eligibility_checks (whatsapp_key);
create index on public.eligibility_checks (ip_hash, created_at desc);

-- Called by the server (secret key) before saving. Returns null, or why it's a duplicate.
create or replace function public.eligibility_duplicate(p_email text, p_phone text, p_whatsapp text)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  e text := lower(btrim(coalesce(p_email, '')));
  -- Only full numbers (9+ digits) are compared, so short or junk entries never match.
  keys text[] := array(
    select right(d, 9) from unnest(array[regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g')]) d
    where length(d) >= 9
  );
  hit record;
begin
  select created_at, 'email' as reason into hit from public.eligibility_checks where email_key = e limit 1;
  if found then return jsonb_build_object('reason', hit.reason, 'at', hit.created_at); end if;

  if array_length(keys, 1) > 0 then
    select created_at, 'phone' as reason into hit from public.eligibility_checks
      where phone_key = any (keys) or whatsapp_key = any (keys)
      order by created_at desc limit 1;
    if found then return jsonb_build_object('reason', hit.reason, 'at', hit.created_at); end if;
  end if;

  return null;
end;
$$;

revoke execute on function public.eligibility_duplicate(text, text, text) from public, anon, authenticated;
grant execute on function public.eligibility_duplicate(text, text, text) to service_role;
