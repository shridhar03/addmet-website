-- =====================================================================
-- Row Level Security
-- Principle: deny by default. Public (anon) may only READ explicitly
-- published content. Every write goes through either the super-admin
-- (checked with is_admin()) or server routes using the service-role key.
-- =====================================================================

do $$
declare t text;
begin
  foreach t in array array['profiles','admin_users','product_categories','products','product_images',
    'product_specifications','product_variants','service_categories','services','industries','enquiries',
    'enquiry_notes','customers','addresses','carts','cart_items','orders','order_items','payments',
    'webhook_events','certifications','documents','gallery_images','website_content','website_settings',
    'activity_logs']
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ---------- admin: full access to everything except append-only logs ----------
do $$
declare t text;
begin
  foreach t in array array['product_categories','products','product_images','product_specifications',
    'product_variants','service_categories','services','industries','enquiries','enquiry_notes','customers',
    'addresses','carts','cart_items','orders','order_items','payments','certifications','documents',
    'gallery_images','website_content','website_settings']
  loop
    execute format('create policy admin_all on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

create policy admin_read on public.admin_users for select to authenticated using (user_id = auth.uid());
create policy admin_read on public.webhook_events for select to authenticated using (public.is_admin());
create policy admin_read on public.activity_logs for select to authenticated using (public.is_admin());
create policy admin_insert on public.activity_logs for insert to authenticated
  with check (public.is_admin() and actor_id = auth.uid());

-- ---------- public read of published content ----------
create policy public_read on public.product_categories for select to anon, authenticated using (is_published);
create policy public_read on public.products for select to anon, authenticated using (status = 'published');
create policy public_read on public.product_images for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and p.status = 'published'));
create policy public_read on public.product_specifications for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and p.status = 'published'));
create policy public_read on public.product_variants for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and p.status = 'published'));
create policy public_read on public.service_categories for select to anon, authenticated using (true);
create policy public_read on public.services for select to anon, authenticated using (status = 'published' and is_verified);
create policy public_read on public.industries for select to anon, authenticated using (status = 'published');
create policy public_read on public.certifications for select to anon, authenticated using (status = 'published');
create policy public_read on public.documents for select to anon, authenticated using (status = 'published');
create policy public_read on public.gallery_images for select to anon, authenticated using (status = 'published');
create policy public_read on public.website_content for select to anon, authenticated using (true);
create policy public_read on public.website_settings for select to anon, authenticated using (is_public);

-- ---------- signed-in customers: their own records only ----------
create policy own_profile on public.profiles for select to authenticated using (id = auth.uid());
create policy own_profile_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy own_customer on public.customers for select to authenticated
  using (user_id = auth.uid() or email = (auth.jwt() ->> 'email'));
create policy own_orders on public.orders for select to authenticated
  using (email = (auth.jwt() ->> 'email'));
create policy own_order_items on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.email = (auth.jwt() ->> 'email')));

-- NOTE: there are intentionally NO anon insert policies.
-- Enquiries, customers, orders and payments are created only by server routes
-- (service role) after validation, rate limiting and price recalculation.

-- Prevent API roles from touching the order-number sequence directly.
revoke all on sequence public.order_number_seq from anon, authenticated;
