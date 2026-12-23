-- Live admin dashboard: broadcast row changes so open admin pages update without a reload.
-- Realtime applies each table's RLS to every subscriber, so staff only hear about rows they can
-- already read (students only about their own).
alter publication supabase_realtime add table
  public.eligibility_checks,
  public.inquiries,
  public.page_views,
  public.security_events,
  public.notes,
  public.applications,
  public.document_requests,
  public.application_messages;
