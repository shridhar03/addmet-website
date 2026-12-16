-- =====================================================================
-- 2FA for the admin, DPDP consent records, enquiry requirements, and
-- full product details for the enquiry-only catalogue.
-- =====================================================================

-- ---------- 2FA: admin data needs an MFA-verified session (aal2) ----------
-- is_admin_user(): "is this account an admin?" (used to route the login to the 2FA step)
create or replace function public.is_admin_user()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;
revoke all on function public.is_admin_user() from public;
grant execute on function public.is_admin_user() to authenticated;

-- is_admin(): used by every RLS policy and storage policy. Now also requires that the
-- session passed a second factor (authenticator app), so a stolen password alone
-- cannot read or change anything.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid())
     and coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2';
$$;

-- ---------- enquiries: requirement details + proof of consent (DPDP Act 2023) ----------
alter table public.enquiries
  add column if not exists requirements jsonb not null default '{}'::jsonb,
  add column if not exists consent_version text,
  add column if not exists consent_at timestamptz;

-- Erase enquiries that never became an order once they are no longer needed
-- (DPDP Act s.8(7)). Run it on a schedule (Supabase -> Database -> Cron) e.g. monthly:
--   select public.purge_stale_enquiries(interval '24 months');
create or replace function public.purge_stale_enquiries(older_than interval default interval '24 months')
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  delete from public.enquiries
   where updated_at < now() - older_than
     and status <> 'converted';
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.purge_stale_enquiries(interval) from public, anon, authenticated;

-- ---------- products: everything the catalogue page shows ----------
alter table public.products
  add column if not exists properties text[] not null default '{}',
  add column if not exists benefits text[] not null default '{}',
  add column if not exists industries text[] not null default '{}';
