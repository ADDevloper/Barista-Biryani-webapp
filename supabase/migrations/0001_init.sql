-- Barista Biryani: Full Schema, Triggers, RLS & Realtime (From Scratch)

create extension if not exists pgcrypto;

-- 1. Enums
create type public.user_role as enum ('customer', 'kitchen', 'admin');
create type public.fulfillment_type as enum ('delivery', 'pickup');
create type public.order_status as enum (
  'pending_payment',
  'placed',
  'accepted',
  'preparing',
  'ready',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'failed'
);
create type public.payment_method as enum ('upi', 'card', 'cod');
create type public.payment_status as enum (
  'pending',
  'authorized',
  'captured',
  'failed',
  'refund_pending',
  'refunded',
  'cod_pending',
  'cod_collected'
);
create type public.delivery_status as enum (
  'not_required',
  'pending_dispatch',
  'assigned',
  'picked_up',
  'in_transit',
  'delivered',
  'cancelled'
);

-- Helper: updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Helper: check if current JWT has kitchen or admin role (reads app_metadata ONLY)
create or replace function public.is_kitchen_staff()
returns boolean
language sql
stable
as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'role') in ('kitchen', 'admin'),
    false
  );
$$;

-- 2. Kitchen Config & Serviceable Zones
create table public.kitchen_config (
  id integer primary key default 1 check (id = 1),
  name text not null,
  lat double precision not null,
  lng double precision not null,
  is_accepting_orders boolean not null default true,
  prep_time_mins integer not null default 22,
  packaging_fee_paise integer not null default 2500 check (packaging_fee_paise >= 0),
  gst_percent numeric(5,2) not null default 5.00 check (gst_percent >= 0),
  updated_at timestamptz not null default now()
);

create trigger trg_kitchen_config_updated_at
  before update on public.kitchen_config
  for each row execute function public.set_updated_at();

create table public.serviceable_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text not null default 'Bengaluru',
  center_lat double precision not null,
  center_lng double precision not null,
  max_radius_km numeric(5,2) not null default 6.00,
  polygon_geojson jsonb,
  base_fee_paise integer not null default 2500 check (base_fee_paise >= 0),
  per_km_fee_paise integer not null default 500 check (per_km_fee_paise >= 0),
  max_fee_paise integer not null default 6500 check (max_fee_paise >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Profiles & Saved Addresses
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  phone text unique,
  full_name text,
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, phone, full_name, role)
  values (
    new.id,
    new.phone,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
    coalesce((new.raw_app_meta_data ->> 'role')::public.user_role, 'customer')
  )
  on conflict (id) do update
    set phone = coalesce(excluded.phone, public.profiles.phone);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.user_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Home',
  address_line text not null,
  house_flat_no text,
  landmark text,
  city text not null default 'Bengaluru',
  lat double precision not null,
  lng double precision not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_user_addresses_user_id on public.user_addresses(user_id);

-- 4. Menu Catalog & Promotions
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  slug text unique not null,
  name text not null,
  subtitle text,
  tag text,
  is_veg boolean not null default false,
  prep_time_label text,
  rating numeric(2,1) default 4.8,
  rating_count_label text default '2.4k+',
  image_url text,
  is_available boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index idx_menu_items_category on public.menu_items(category_id);

create table public.item_variants (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references public.menu_items(id) on delete cascade,
  code text not null,
  label text not null,
  sublabel text,
  price_paise integer not null check (price_paise >= 0),
  is_popular boolean not null default false,
  is_available boolean not null default true,
  sort_order integer not null default 0,
  unique (menu_item_id, code)
);

create table public.spice_levels (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  label text not null,
  description text,
  is_default boolean not null default false,
  sort_order integer not null default 0
);

create table public.addons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  price_paise integer not null check (price_paise >= 0),
  is_veg boolean not null default true,
  is_available boolean not null default true,
  sort_order integer not null default 0
);

create table public.item_addons (
  menu_item_id uuid not null references public.menu_items(id) on delete cascade,
  addon_id uuid not null references public.addons(id) on delete cascade,
  primary key (menu_item_id, addon_id)
);

create table public.upsell_items (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  tag text,
  price_paise integer not null check (price_paise >= 0),
  is_veg boolean not null default true,
  is_available boolean not null default true,
  sort_order integer not null default 0
);

create table public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  description text not null,
  discount_type text not null check (discount_type in ('flat', 'percent')),
  discount_value integer not null check (discount_value > 0),
  max_discount_paise integer,
  min_order_paise integer not null default 0 check (min_order_paise >= 0),
  max_uses_per_user integer not null default 5,
  max_total_uses integer,
  starts_at timestamptz not null default now(),
  expires_at timestamptz,
  is_active boolean not null default true
);

-- 5. Orders, Order Items & Status Events
create sequence public.order_code_seq start 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text unique not null default ('BB-' || nextval('public.order_code_seq')::text),
  user_id uuid not null references public.profiles(id) on delete restrict,
  fulfillment public.fulfillment_type not null,
  status public.order_status not null default 'pending_payment',
  payment_method public.payment_method not null,
  payment_status public.payment_status not null default 'pending',
  delivery_address_snapshot jsonb,
  item_total_paise integer not null check (item_total_paise >= 0),
  packaging_fee_paise integer not null check (packaging_fee_paise >= 0),
  delivery_fee_paise integer not null check (delivery_fee_paise >= 0),
  gst_paise integer not null check (gst_paise >= 0),
  discount_paise integer not null default 0 check (discount_paise >= 0),
  grand_total_paise integer not null check (grand_total_paise >= 0),
  promo_code text,
  instructions text,
  delivery_pin text not null default lpad((floor(random() * 9000) + 1000)::text, 4, '0'),
  estimated_minutes integer default 25,
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create index idx_orders_user_created on public.orders(user_id, created_at desc);
create index idx_orders_status_created on public.orders(status, created_at desc);

create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create table public.promo_redemptions (
  id uuid primary key default gen_random_uuid(),
  promo_id uuid not null references public.promo_codes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  discount_applied_paise integer not null check (discount_applied_paise >= 0),
  created_at timestamptz not null default now(),
  unique (promo_id, order_id)
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  item_type text not null check (item_type in ('menu_item', 'upsell')),
  menu_item_id uuid references public.menu_items(id) on delete set null,
  variant_id uuid references public.item_variants(id) on delete set null,
  upsell_item_id uuid references public.upsell_items(id) on delete set null,
  item_name text not null,
  variant_label text,
  spice_label text,
  addons_snapshot jsonb not null default '[]'::jsonb,
  unit_price_paise integer not null check (unit_price_paise >= 0),
  qty integer not null check (qty > 0),
  line_total_paise integer not null check (line_total_paise >= 0)
);

create index idx_order_items_order_id on public.order_items(order_id);

create table public.order_status_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status public.order_status,
  to_status public.order_status not null,
  actor_id uuid references public.profiles(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);

create index idx_order_status_events_order on public.order_status_events(order_id, created_at);

-- 6. Payments & Webhook Events
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete restrict,
  provider text not null check (provider in ('razorpay', 'cod')),
  method public.payment_method not null,
  status public.payment_status not null default 'pending',
  amount_paise integer not null check (amount_paise >= 0),
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  razorpay_signature text,
  failure_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_payments_order_id on public.payments(order_id);

create trigger trg_payments_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

create table public.payment_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'razorpay',
  event_id text unique not null,
  event_type text not null,
  payload jsonb not null,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

-- 7. Third-Party Delivery (3PL) Boundary
create table public.deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid unique not null references public.orders(id) on delete cascade,
  provider text not null default 'manual_3pl',
  external_task_id text,
  status public.delivery_status not null default 'pending_dispatch',
  tracking_url text,
  rider_name text,
  rider_phone text,
  vehicle_number text,
  rider_lat double precision,
  rider_lng double precision,
  raw_last_webhook jsonb,
  updated_at timestamptz not null default now()
);

create trigger trg_deliveries_updated_at
  before update on public.deliveries
  for each row execute function public.set_updated_at();

-- 8. Row-Level Security (RLS)
alter table public.kitchen_config enable row level security;
alter table public.serviceable_zones enable row level security;
alter table public.profiles enable row level security;
alter table public.user_addresses enable row level security;
alter table public.categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.item_variants enable row level security;
alter table public.spice_levels enable row level security;
alter table public.addons enable row level security;
alter table public.item_addons enable row level security;
alter table public.upsell_items enable row level security;
alter table public.promo_codes enable row level security;
alter table public.promo_redemptions enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_events enable row level security;
alter table public.payments enable row level security;
alter table public.payment_webhook_events enable row level security;
alter table public.deliveries enable row level security;

-- Public Read Policies (Catalog + Kitchen Config + Zones)
create policy "Public read kitchen_config" on public.kitchen_config for select to anon, authenticated using (true);
create policy "Public read serviceable_zones" on public.serviceable_zones for select to anon, authenticated using (is_active = true);
create policy "Public read categories" on public.categories for select to anon, authenticated using (is_active = true);
create policy "Public read menu_items" on public.menu_items for select to anon, authenticated using (true);
create policy "Public read item_variants" on public.item_variants for select to anon, authenticated using (true);
create policy "Public read spice_levels" on public.spice_levels for select to anon, authenticated using (true);
create policy "Public read addons" on public.addons for select to anon, authenticated using (true);
create policy "Public read item_addons" on public.item_addons for select to anon, authenticated using (true);
create policy "Public read upsell_items" on public.upsell_items for select to anon, authenticated using (true);

-- Profiles: Users read/update own profile; kitchen staff can read all
create policy "Users select own profile" on public.profiles for select to authenticated
  using ((select auth.uid()) = id or public.is_kitchen_staff());
create policy "Users update own profile" on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- User Addresses: Users manage own addresses
create policy "Users select own addresses" on public.user_addresses for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users insert own addresses" on public.user_addresses for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users update own addresses" on public.user_addresses for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users delete own addresses" on public.user_addresses for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Orders, Order Items, Status Events, Deliveries, Payments: Customer reads own; Kitchen reads all
create policy "Users select own orders" on public.orders for select to authenticated
  using ((select auth.uid()) = user_id or public.is_kitchen_staff());

create policy "Users select own order_items" on public.order_items for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = (select auth.uid()) or public.is_kitchen_staff())
    )
  );

create policy "Users select own order_status_events" on public.order_status_events for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = (select auth.uid()) or public.is_kitchen_staff())
    )
  );

create policy "Users select own deliveries" on public.deliveries for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = (select auth.uid()) or public.is_kitchen_staff())
    )
  );

create policy "Users select own payments" on public.payments for select to authenticated
  using ((select auth.uid()) = user_id or public.is_kitchen_staff());

-- Grant Data API access
grant usage on schema public to anon, authenticated;
grant select on public.kitchen_config, public.serviceable_zones, public.categories,
  public.menu_items, public.item_variants, public.spice_levels, public.addons,
  public.item_addons, public.upsell_items to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.user_addresses to authenticated;
grant select on public.orders, public.order_items, public.order_status_events,
  public.deliveries, public.payments to authenticated;

-- 9. Realtime Publication
alter publication supabase_realtime add table public.orders;
alter publication supabase_realtime add table public.deliveries;
