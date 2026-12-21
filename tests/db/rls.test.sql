\set ON_ERROR_STOP on
-- fixtures (as superuser)
insert into auth.users (id, email) values
 ('00000000-0000-0000-0000-00000000000a','admin@addmet.test'),
 ('00000000-0000-0000-0000-00000000000b','buyer@example.com'),
 ('00000000-0000-0000-0000-00000000000c','other@example.com');
insert into public.admin_users (user_id) values ('00000000-0000-0000-0000-00000000000a');
insert into public.products (slug,name,status,purchase_mode,price_paise) values ('pub','Published','published','fixed_price',10000),('draft','Draft','draft','quote_only',null);
insert into public.enquiries (full_name,email,message) values ('Test User','t@example.com','Hello there, testing.');
insert into public.customers (email,full_name) values ('buyer@example.com','Buyer'),('other@example.com','Other');
insert into public.orders (customer_id,email,subtotal_paise,tax_paise,shipping_paise,total_paise,billing_address,shipping_address,idempotency_key)
 select id,email,10000,1800,0,11800,'{}','{}', 'k-'||email from public.customers;

create function pg_temp.check(label text, ok boolean) returns void language plpgsql as $$
begin if not ok then raise exception 'FAIL: %', label; end if; raise notice 'PASS: %', label; end $$;

-- ===== anon =====
set role anon; select set_config('request.jwt.claim.sub','',false), set_config('request.jwt.claims','{}',false);
select pg_temp.check('anon sees only published products', (select count(*) from public.products) = 1);
select pg_temp.check('anon sees 8 verified services', (select count(*) from public.services) = 8);
select pg_temp.check('anon cannot read enquiries', (select count(*) from public.enquiries) = 0);
select pg_temp.check('anon cannot read customers', (select count(*) from public.customers) = 0);
select pg_temp.check('anon cannot read orders', (select count(*) from public.orders) = 0);
select pg_temp.check('anon cannot read payments', (select count(*) from public.payments) = 0);
do $$ begin
  begin insert into public.enquiries (full_name,email,message) values ('Spam Bot','x@y.zz','direct insert attempt');
    raise exception 'FAIL: anon insert enquiry allowed';
  exception when insufficient_privilege then raise notice 'PASS: anon cannot insert enquiries'; end;
  begin update public.products set price_paise=1 where slug='pub';
    if found then raise exception 'FAIL: anon updated product'; end if; raise notice 'PASS: anon cannot update products';
  exception when insufficient_privilege then raise notice 'PASS: anon cannot update products'; end;
end $$;
reset role;

-- ===== customer (buyer) =====
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000b',false),
       set_config('request.jwt.claims','{"email":"buyer@example.com"}',false);
select pg_temp.check('buyer sees exactly own order', (select count(*) from public.orders) = 1 and (select email from public.orders limit 1) = 'buyer@example.com');
select pg_temp.check('buyer cannot read enquiries', (select count(*) from public.enquiries) = 0);
select pg_temp.check('buyer not admin', not public.is_admin());
select pg_temp.check('buyer sees no draft products', (select count(*) from public.products where slug='draft') = 0);
do $$ begin
  update public.orders set status='paid';
  if found then raise exception 'FAIL: buyer changed order status'; end if;
  raise notice 'PASS: buyer cannot mark order paid';
end $$;
do $$ begin
  begin insert into public.admin_users (user_id) values ('00000000-0000-0000-0000-00000000000b');
    raise exception 'FAIL: buyer self-promoted to admin';
  exception when insufficient_privilege then raise notice 'PASS: buyer cannot become admin'; end;
end $$;
reset role;

-- ===== admin =====
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false),
       set_config('request.jwt.claims','{"email":"admin@addmet.test","aal":"aal1"}',false);
-- Password only (no 2FA code yet): recognised as the admin account, but no admin data access.
select pg_temp.check('admin account recognised before 2FA', public.is_admin_user());
select pg_temp.check('password alone is not admin (2FA required)', not public.is_admin());
select pg_temp.check('no enquiries without 2FA', (select count(*) from public.enquiries) = 0);
update public.services set name = 'hacked' where slug = 'chemical-nickel';
select pg_temp.check('cannot edit services without 2FA', (select count(*) from public.services where name = 'hacked') = 0);
-- After the 6-digit code (aal2):
select set_config('request.jwt.claims','{"email":"admin@addmet.test","aal":"aal2"}',false);
select pg_temp.check('admin is_admin()', public.is_admin());
select pg_temp.check('admin sees all orders', (select count(*) from public.orders) = 2);
select pg_temp.check('admin sees enquiries', (select count(*) from public.enquiries) = 1);
select pg_temp.check('admin sees draft products', (select count(*) from public.products) = 2);
update public.enquiries set status='contacted';
select pg_temp.check('admin updated enquiry status', (select status from public.enquiries limit 1) = 'contacted');
insert into public.services (slug, name, category_slug, images, before_after, status, is_verified, sort_order)
values ('hard-chrome', 'Hard Chrome', 'finishing', '[{"src":"services/a.webp","alt":"A"}]', '{"before":"services/b.webp","after":"services/c.webp"}', 'published', true, 99);
select pg_temp.check('admin creates a service with photos', (select count(*) from public.services where slug = 'hard-chrome' and before_after->>'after' = 'services/c.webp') = 1);
update public.services set images = '[]', before_after = null where slug = 'hard-chrome';
select pg_temp.check('admin removes service photos', (select images = '[]'::jsonb and before_after is null from public.services where slug = 'hard-chrome'));
delete from public.services where slug = 'hard-chrome';
select pg_temp.check('admin deletes a service', not exists (select 1 from public.services where slug = 'hard-chrome'));
insert into public.activity_logs (actor_id, action, entity) values (auth.uid(), 'test', 'enquiries');
do $$ begin
  begin delete from public.activity_logs; 
    if found then raise exception 'FAIL: admin deleted audit log'; end if;
    raise notice 'PASS: audit log is append-only';
  exception when insufficient_privilege then raise notice 'PASS: audit log is append-only'; end;
end $$;
reset role;

-- ===== constraints =====
do $$ begin
  begin insert into public.admin_users (user_id) values ('00000000-0000-0000-0000-00000000000c');
    raise exception 'FAIL: second super admin allowed';
  exception when unique_violation then raise notice 'PASS: only one super-admin allowed'; end;
  begin insert into public.products (slug,name,purchase_mode) values ('bad','Bad','fixed_price');
    raise exception 'FAIL: fixed price without price';
  exception when check_violation then raise notice 'PASS: fixed_price requires price'; end;
  begin insert into public.orders (customer_id,email,subtotal_paise,tax_paise,shipping_paise,total_paise,billing_address,shipping_address,idempotency_key)
    select id,email,100,18,0,999,'{}','{}','bad' from public.customers limit 1;
    raise exception 'FAIL: inconsistent order total';
  exception when check_violation then raise notice 'PASS: order total must equal parts'; end;
  begin insert into public.orders (customer_id,email,subtotal_paise,tax_paise,shipping_paise,total_paise,billing_address,shipping_address,idempotency_key)
    select id,email,10000,1800,0,11800,'{}','{}','k-buyer@example.com' from public.customers limit 1;
    raise exception 'FAIL: duplicate idempotency key';
  exception when unique_violation then raise notice 'PASS: duplicate order submission rejected'; end;
end $$;
\echo ALL RLS TESTS PASSED
