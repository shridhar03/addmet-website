-- =====================================================================
-- Services managed from the admin panel: product category for the
-- catalogue and an optional before/after photo pair.
-- =====================================================================
alter table public.services
  add column if not exists category_slug text,
  add column if not exists before_after jsonb
    check (before_after is null or jsonb_typeof(before_after) = 'object');

comment on column public.services.category_slug is
  'Catalogue group: electroless-nickel | lubricious | finishing';
comment on column public.services.before_after is
  '{"before": path, "after": path, "alt": text, "caption": text} — shown as a comparison slider';

-- ---------- live "new enquiry" alerts in the admin panel ----------
-- Supabase Realtime sends inserts to the signed-in admin. It applies the same RLS
-- select policy as normal queries, so only an admin with a 2FA session receives them.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'enquiries') then
    alter publication supabase_realtime add table public.enquiries;
  end if;
end $$;
