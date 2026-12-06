-- This project does not grant API roles access to new tables by default.
-- Grant only what each role needs; row level security then decides which rows.

grant usage on schema public to anon, authenticated, service_role;

-- Server (secret key): full access, bypasses RLS
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Visitors (no login): send a message or an eligibility check, read published site content
grant insert on public.inquiries, public.eligibility_checks to anon;
grant select on public.partner_schools, public.partners, public.credentials to anon;

-- Signed-in users (applicants and staff)
grant select, update on public.profiles to authenticated;
grant select, insert, update on public.eligibility_checks to authenticated;
grant select, insert, update on public.applications to authenticated;
grant select on public.payments to authenticated;
grant select, insert, update, delete on public.documents to authenticated;
grant select on public.status_history to authenticated;
grant select, insert, update on public.inquiries to authenticated;
grant select, insert, update, delete on public.notes to authenticated;
grant usage on all sequences in schema public to authenticated;
grant select, insert, update, delete on public.partner_schools, public.partners, public.credentials to authenticated;

-- Functions used inside policies
grant execute on function public.is_staff() to anon, authenticated;
grant execute on function public.current_user_role() to authenticated;
