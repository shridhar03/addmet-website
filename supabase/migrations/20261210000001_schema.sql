-- =====================================================================
-- ADD MET Surface Technology — core schema
-- =====================================================================
create extension if not exists pgcrypto;
create extension if not exists citext;

-- ---------- helpers ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------- enums ----------
create type public.publish_status as enum ('draft', 'published', 'archived');
create type public.purchase_mode as enum ('fixed_price', 'quote_only', 'unavailable');
create type public.stock_status as enum ('in_stock', 'made_to_order', 'out_of_stock');
create type public.enquiry_status as enum ('new', 'contacted', 'in_discussion', 'quotation_sent', 'converted', 'closed');
create type public.enquiry_type as enum ('general', 'quote', 'service', 'product', 'order_conversion');
create type public.order_status as enum ('pending_payment', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded', 'payment_failed');
create type public.payment_status as enum ('created', 'authorized', 'captured', 'failed', 'refunded');
create type public.address_kind as enum ('billing', 'shipping');

-- ---------- identity ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'super_admin' check (role in ('super_admin')),
  created_at timestamptz not null default now()
);

-- Only ONE super-admin initially. Enforced by a unique partial index.
create unique index admin_users_single_super_admin on public.admin_users ((role)) where role = 'super_admin';

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- catalogue ----------
create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(name) between 1 and 120),
  description text,
  sort_order int not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.product_categories (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(name) between 1 and 200),
  sku text unique,
  short_description text,
  description text,
  applications text[] not null default '{}',
  purchase_mode public.purchase_mode not null default 'quote_only',
  price_paise bigint check (price_paise is null or price_paise > 0),
  gst_rate numeric(5,2) not null default 18.00 check (gst_rate >= 0 and gst_rate <= 28),
  shipping_paise bigint not null default 0 check (shipping_paise >= 0),
  stock_status public.stock_status not null default 'made_to_order',
  status public.publish_status not null default 'draft',
  is_featured boolean not null default false,
  datasheet_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fixed_price_requires_price check (purchase_mode <> 'fixed_price' or price_paise is not null)
);
create index products_category_idx on public.products (category_id);
create index products_status_idx on public.products (status);
create index products_search_idx on public.products using gin (to_tsvector('simple', coalesce(name,'') || ' ' || coalesce(short_description,'') || ' ' || coalesce(sku,'')));

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  storage_path text not null,
  alt text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on public.product_images (product_id, sort_order);

create table public.product_specifications (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  label text not null check (length(label) between 1 and 120),
  value text not null check (length(value) between 1 and 500),
  sort_order int not null default 0
);
create index product_specs_product_idx on public.product_specifications (product_id, sort_order);

-- Optional purchasable variants of a product (e.g. size/finish). A variant price overrides the product price.
create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  name text not null,
  sku text unique,
  price_paise bigint check (price_paise is null or price_paise > 0),
  stock_status public.stock_status not null default 'made_to_order',
  sort_order int not null default 0
);
create index product_variants_product_idx on public.product_variants (product_id);

-- ---------- services / industries ----------
create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sort_order int not null default 0
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.service_categories (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  short text,
  overview text[] not null default '{}',
  properties text[] not null default '{}',
  benefits text[] not null default '{}',
  applications text[] not null default '{}',
  specs jsonb not null default '[]'::jsonb check (jsonb_typeof(specs) = 'array'),
  industry_slugs text[] not null default '{}',
  images jsonb not null default '[]'::jsonb check (jsonb_typeof(images) = 'array'),
  status public.publish_status not null default 'draft',
  is_verified boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.industries (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  status public.publish_status not null default 'published',
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- CRM ----------
create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('ENQ-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8))),
  full_name text not null check (length(full_name) between 2 and 120),
  company_name text check (length(company_name) <= 160),
  email citext not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text check (length(phone) <= 30),
  interest text check (length(interest) <= 200),
  enquiry_type public.enquiry_type not null default 'general',
  message text not null check (length(message) between 10 and 5000),
  quantity text check (length(quantity) <= 120),
  attachment_path text,
  status public.enquiry_status not null default 'new',
  source_page text,
  ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index enquiries_status_idx on public.enquiries (status, created_at desc);
create index enquiries_created_idx on public.enquiries (created_at desc);
create index enquiries_ip_idx on public.enquiries (ip_hash, created_at desc);

create table public.enquiry_notes (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references public.enquiries (id) on delete cascade,
  author_id uuid references auth.users (id) on delete set null,
  body text not null check (length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index enquiry_notes_enquiry_idx on public.enquiry_notes (enquiry_id, created_at);

-- ---------- commerce ----------
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  email citext not null unique,
  full_name text not null,
  company_name text,
  phone text,
  gstin text check (gstin is null or gstin ~ '^[0-9A-Z]{15}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  kind public.address_kind not null,
  full_name text not null,
  line1 text not null,
  line2 text,
  city text not null,
  state text not null,
  postal_code text not null check (postal_code ~ '^[1-9][0-9]{5}$'),
  country text not null default 'IN',
  phone text,
  created_at timestamptz not null default now()
);
create index addresses_customer_idx on public.addresses (customer_id);

-- Server-side cart persistence (reserved for signed-in customers; the storefront
-- keeps the cart in the browser and always re-prices on the server at checkout).
create table public.carts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  quantity int not null check (quantity between 1 and 999),
  unique (cart_id, product_id)
);

create sequence public.order_number_seq start 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('AM-' || nextval('public.order_number_seq')),
  customer_id uuid not null references public.customers (id) on delete restrict,
  email citext not null,
  status public.order_status not null default 'pending_payment',
  subtotal_paise bigint not null check (subtotal_paise >= 0),
  tax_paise bigint not null check (tax_paise >= 0),
  shipping_paise bigint not null check (shipping_paise >= 0),
  total_paise bigint not null check (total_paise > 0),
  currency text not null default 'INR' check (currency = 'INR'),
  billing_address jsonb not null,
  shipping_address jsonb not null,
  notes text,
  razorpay_order_id text unique,
  -- client-generated key prevents duplicate orders on double-submit
  idempotency_key text not null unique,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint total_matches check (total_paise = subtotal_paise + tax_paise + shipping_paise)
);
create index orders_status_idx on public.orders (status, created_at desc);
create index orders_customer_idx on public.orders (customer_id);
create index orders_email_idx on public.orders (email);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  variant_id uuid references public.product_variants (id) on delete set null,
  variant_name text,
  sku text,
  unit_price_paise bigint not null check (unit_price_paise > 0),
  gst_rate numeric(5,2) not null,
  quantity int not null check (quantity between 1 and 999),
  line_total_paise bigint not null check (line_total_paise = unit_price_paise * quantity)
);
create index order_items_order_idx on public.order_items (order_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  provider text not null default 'razorpay',
  razorpay_order_id text not null,
  razorpay_payment_id text unique,
  amount_paise bigint not null check (amount_paise > 0),
  status public.payment_status not null default 'created',
  verified_signature boolean not null default false,
  method text,
  error_code text,
  error_description text,
  raw_event jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);
create index payments_rzp_order_idx on public.payments (razorpay_order_id);

-- Processed webhook event ids — makes webhook handling idempotent.
create table public.webhook_events (
  id text primary key,
  provider text not null,
  event text not null,
  received_at timestamptz not null default now()
);

-- ---------- content ----------
create table public.certifications (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  issuer text,
  certificate_number text,
  valid_until date,
  file_path text,
  image_path text,
  status public.publish_status not null default 'draft',
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text not null default 'datasheet',
  file_path text not null,
  file_size_bytes bigint,
  status public.publish_status not null default 'draft',
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.gallery_images (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null,
  alt text not null default '',
  caption text,
  status public.publish_status not null default 'published',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- Free-form page content blocks, keyed (e.g. "home.hero", "about.intro").
create table public.website_content (
  key text primary key check (key ~ '^[a-z0-9_.-]+$'),
  title text,
  body text,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.website_settings (
  key text primary key check (key ~ '^[a-z0-9_.-]+$'),
  value jsonb not null,
  is_public boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.activity_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index activity_logs_created_idx on public.activity_logs (created_at desc);

-- ---------- updated_at triggers ----------
do $$
declare t text;
begin
  foreach t in array array['profiles','product_categories','products','services','industries','enquiries',
    'customers','carts','orders','payments','certifications','documents','website_content','website_settings']
  loop
    execute format('create trigger %I_updated_at before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;

-- ---------- new user -> profile ----------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();
