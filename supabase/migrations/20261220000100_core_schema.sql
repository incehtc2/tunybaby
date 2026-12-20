-- =====================================================================
-- Tuny Baby — çekirdek şema (spec §3.3)
-- Kurallar:
--   * Para tutarları kuruş cinsinden integer (`*_kurus`). Kayan nokta yok.
--   * Silme yerine pasifleştirme (is_active / deleted_at).
--   * Sipariş kalemleri fiyat, ad ve adres için snapshot saklar.
--   * RLS politikaları ayrı migration'da (…_rls.sql).
-- Spec'e eklenenler (TODO(spec) ile işaretli): profiles (users yerine), staff_roles,
-- child_profiles, consent_events, product_colors, product_certificates, collections,
-- store_settings, return_items.
-- =====================================================================

create schema if not exists extensions;
create extension if not exists citext with schema extensions;

-- ---------------------------------------------------------------------
-- Enum'lar (packages/domain/src/catalog/enums.ts ile birebir)
-- ---------------------------------------------------------------------
create type public.size_code as enum ('0-3m','3-6m','6-9m','9-12m','12-18m','18-24m','2-3y');
create type public.closure_type as enum ('snap','zipper','button','back_closure','none');
create type public.fit_type as enum ('slim','regular','relaxed');
create type public.product_gender as enum ('girl','boy','unisex');
create type public.staff_role as enum ('admin','editor','warehouse','support');
create type public.consent_type as enum ('kvkk','marketing','personalized_ads','child_data');
create type public.review_status as enum ('pending','approved','rejected');
create type public.fit_feedback as enum ('small','true_to_size','large');
create type public.coupon_type as enum ('percent','fixed','free_shipping');
create type public.order_status as enum (
  'awaiting_payment','preparing','shipped','delivered','return_in_progress','returned','cancelled'
);
create type public.payment_status as enum ('pending','paid','failed','refunded','partially_refunded');
create type public.payment_method as enum ('card','apple_pay','google_pay','bank_transfer','cash_on_delivery');
create type public.shipment_status as enum ('preparing','shipped','out_for_delivery','delivered','returned');
create type public.return_status as enum ('requested','approved','rejected','in_transit','received','refunded');
create type public.return_reason as enum ('size_mismatch','not_liked','damaged','wrong_item');
create type public.banner_link_type as enum ('product','category','collection','url','none');
create type public.certificate_kind as enum ('dye_test','formaldehyde_test','azo_dye_test','conformity');

-- ---------------------------------------------------------------------
-- Yardımcılar
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Kullanıcılar
-- TODO(spec): §3.3 `users` tablosu, Supabase `auth.users` ile çakışmasın diye `profiles` olarak adlandırıldı.
-- E-posta ve telefon auth.users'ta tutulur; burada tekrarlanmaz (veri minimizasyonu).
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 80),
  birth_date date,                         -- isteğe bağlı (doğum günü kampanyası, §9)
  kvkk_consent_at timestamptz,
  marketing_consent_at timestamptz,        -- null = izin yok (varsayılan kapalı, §9)
  personalized_ads_consent_at timestamptz, -- §9: ayrı, varsayılan kapalı
  notify_campaigns boolean not null default false,
  theme text not null default 'system' check (theme in ('system','light','dark')),
  locale text not null default 'tr' check (locale in ('tr','en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Rol ayrı tabloda: kullanıcı kendi profilini güncelleyebilir ama rolünü değiştiremez (§9, §11).
create table public.staff_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.staff_role not null,
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);

-- Rıza geçmişi (KVKK ispat yükümlülüğü). Yalnızca eklenir, güncellenmez.
create table public.consent_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  consent public.consent_type not null,
  granted boolean not null,
  text_version text not null default 'v1-taslak',
  created_at timestamptz not null default now()
);
create index consent_events_user_idx on public.consent_events (user_id, created_at desc);

-- Çocuk profilleri (§1.1). Yalnızca doğum ayı/yılı; fotoğraf, soyadı, tam tarih YOK.
-- §9: reklam/profillemede kullanılmaz, loglanmaz, personel erişemez (RLS).
create table public.child_profiles (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references auth.users (id) on delete cascade,
  nickname text check (char_length(nickname) <= 30),
  birth_year smallint not null check (birth_year between 2015 and 2100),
  birth_month smallint not null check (birth_month between 1 and 12),
  gender text check (gender in ('girl','boy')),
  height_cm numeric(4,1) check (height_cm between 40 and 120),
  weight_kg numeric(4,1) check (weight_kg between 1.5 and 30),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index child_profiles_parent_idx on public.child_profiles (parent_id);
create trigger child_profiles_updated_at before update on public.child_profiles
  for each row execute function public.set_updated_at();

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) <= 40),
  full_name text not null check (char_length(full_name) <= 80),
  phone text not null check (phone ~ '^\+905\d{9}$'),
  city text not null,
  district text not null,
  address_line text not null check (char_length(address_line) <= 250),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index addresses_user_idx on public.addresses (user_id);
-- Kullanıcı başına tek varsayılan adres
create unique index addresses_one_default on public.addresses (user_id) where is_default;
create trigger addresses_updated_at before update on public.addresses
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Katalog
-- ---------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories (id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_tr text not null,
  icon text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index categories_parent_idx on public.categories (parent_id, sort_order);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 2 and 80),
  description text not null,
  long_description text,
  category_id uuid not null references public.categories (id) on delete restrict,
  brand text not null default 'Tuny Baby',
  gender public.product_gender not null default 'unisex',
  fabric_composition text not null,
  closure_type public.closure_type not null,
  has_cords boolean not null default false,     -- §1.1 ip/bağcık güvenlik uyarısı
  wash_temp_c smallint not null check (wash_temp_c in (30, 40, 60)),
  care_codes text[] not null default '{}',
  safety_tags text[] not null default '{}',
  fit_type public.fit_type,
  usage_warning text,
  origin_country char(2),
  model_info text,                              -- "Model 92 cm, 2–3 yaş bedeni giyiyor"
  price_kurus integer not null check (price_kurus >= 0),
  compare_at_kurus integer check (compare_at_kurus is null or compare_at_kurus > price_kurus),
  currency char(3) not null default 'TRY',
  is_demo boolean not null default true,        -- §1.2 portfolyo: her yerde "Demo" etiketi
  is_active boolean not null default false,     -- taslak varsayılan
  search_text text generated always as (lower(name || ' ' || brand || ' ' || coalesce(description, ''))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products (category_id) where is_active;
create index products_created_idx on public.products (created_at desc) where is_active;
create index products_safety_tags_idx on public.products using gin (safety_tags);
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

-- TODO(spec): §3.3 product_images.color_id bir renk tablosu ima ediyor; product_colors eklendi.
create table public.product_colors (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  name text not null check (char_length(name) <= 40),
  hex char(7) not null check (hex ~ '^#[0-9A-Fa-f]{6}$'),
  pattern text,                                  -- desen renkten ayrı (§1.1)
  sort_order int not null default 0,
  unique (product_id, name, pattern)
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  color_id uuid not null references public.product_colors (id) on delete cascade,
  sku text not null unique,
  size public.size_code not null,
  price_override_kurus integer check (price_override_kurus >= 0),
  -- stock_qty >= 0: eşzamanlı düşümde aşırı satış veritabanı seviyesinde engellenir (§3.2, §17)
  stock_qty integer not null default 0 check (stock_qty >= 0),
  chest_cm numeric(4,1),
  length_cm numeric(4,1),
  sleeve_cm numeric(4,1),
  is_active boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (color_id, size)
);
create index product_variants_product_idx on public.product_variants (product_id);
create trigger product_variants_updated_at before update on public.product_variants
  for each row execute function public.set_updated_at();

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  color_id uuid references public.product_colors (id) on delete set null,
  url text not null,
  alt_text text not null,                       -- §7: ürün adı + renk + kısa tanım
  width int,
  height int,
  blurhash text,                                -- §8 blur-up önizleme
  sort_order int not null default 0
);
create index product_images_product_idx on public.product_images (product_id, color_id, sort_order);

create table public.product_certificates (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  kind public.certificate_kind not null,
  title text not null,
  file_url text,
  is_demo boolean not null default true          -- §1.2: belge yoksa sahte bilgi gösterilmez, "Demo" işaretlenir
);

create table public.size_guides (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null unique references public.categories (id) on delete cascade,
  measurements_json jsonb not null
);

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text,
  cover_url text,
  cover_alt text,
  sort_order int not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default false
);
create table public.collection_products (
  collection_id uuid not null references public.collections (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  sort_order int not null default 0,
  primary key (collection_id, product_id)
);

-- ---------------------------------------------------------------------
-- Yorumlar, favoriler, stok uyarısı
-- ---------------------------------------------------------------------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null, -- hesap silinse de yorum anonim kalır
  rating smallint not null check (rating between 1 and 5),
  title text check (char_length(title) <= 80),
  body text check (char_length(body) <= 2000),
  size public.size_code,
  fit_feedback public.fit_feedback,
  child_height_cm numeric(4,1),                  -- §1.1 "Çocuğum X boyunda, Y kilo"
  child_weight_kg numeric(4,1),
  is_verified_purchase boolean not null default false,
  status public.review_status not null default 'pending',
  created_at timestamptz not null default now()
);
create index reviews_product_idx on public.reviews (product_id, created_at desc) where status = 'approved';

create table public.review_photos (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews (id) on delete cascade,
  url text not null
);

create table public.favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table public.stock_alerts (
  user_id uuid not null references auth.users (id) on delete cascade,
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  created_at timestamptz not null default now(),
  notified_at timestamptz,
  primary key (user_id, variant_id)
);

-- ---------------------------------------------------------------------
-- Sepet
-- Misafir sepeti cihazda tutulur (§5.7 çevrimdışı) ve girişte birleştirilir.
-- TODO(spec): session_id ile sunucu tarafı misafir sepeti Faz 3'te Edge Function üzerinden değerlendirilecek.
-- ---------------------------------------------------------------------
create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete cascade,
  session_id text unique,
  updated_at timestamptz not null default now(),
  check (user_id is not null or session_id is not null)
);
create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts (id) on delete cascade,
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  quantity int not null check (quantity between 1 and 20),
  unique (cart_id, variant_id)
);

-- ---------------------------------------------------------------------
-- Kupon, sipariş, kargo, iade
-- ---------------------------------------------------------------------
create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code extensions.citext not null unique,
  type public.coupon_type not null,
  value integer not null check (value >= 0),     -- percent: 1–100, fixed: kuruş
  min_order_kurus integer not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  usage_limit int,
  per_user_limit int,
  used_count int not null default 0,
  is_active boolean not null default true,
  check (type <> 'percent' or value between 1 and 100)
);

create sequence public.order_no_seq start 100001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null unique default ('TB' || nextval('public.order_no_seq')),
  user_id uuid references auth.users (id) on delete set null, -- hesap silinince sipariş anonimleşir, fatura yasal saklanır
  guest_email extensions.citext,
  status public.order_status not null default 'awaiting_payment',
  subtotal_kurus integer not null check (subtotal_kurus >= 0),
  discount_kurus integer not null default 0 check (discount_kurus >= 0),
  shipping_kurus integer not null default 0 check (shipping_kurus >= 0),
  grand_total_kurus integer not null check (grand_total_kurus >= 0),
  coupon_code extensions.citext,
  payment_method public.payment_method not null default 'card',
  payment_status public.payment_status not null default 'pending',
  payment_provider_ref text,
  installments smallint not null default 1,
  idempotency_key uuid not null unique,          -- §5.8 çift tıklama koruması
  shipping_address_snapshot jsonb not null,
  is_gift boolean not null default false,        -- §1.1 hediye modu
  gift_note text check (char_length(gift_note) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (grand_total_kurus = subtotal_kurus - discount_kurus + shipping_kurus)
);
create index orders_user_idx on public.orders (user_id, created_at desc);
create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete set null,
  product_name_snapshot text not null,
  image_url_snapshot text,
  sku text not null,
  size public.size_code not null,
  color text not null,
  unit_price_kurus integer not null check (unit_price_kurus >= 0),
  quantity int not null check (quantity > 0)
);
create index order_items_order_idx on public.order_items (order_id);

create table public.shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  carrier text not null,
  tracking_no text,
  status public.shipment_status not null default 'preparing',
  events jsonb not null default '[]',            -- zaman çizelgesi (simüle, §1.2)
  shipped_at timestamptz,
  delivered_at timestamptz
);
create index shipments_order_idx on public.shipments (order_id);

create table public.returns (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  status public.return_status not null default 'requested',
  reason public.return_reason not null,
  note text,
  photo_urls text[] not null default '{}',
  requested_at timestamptz not null default now(),
  return_code text,
  return_tracking_no text,
  refund_kurus integer check (refund_kurus >= 0),
  check (reason <> 'damaged' or cardinality(photo_urls) > 0) -- §5.10 hasarlıda fotoğraf zorunlu
);
-- TODO(spec): §3.3 returns kalem bazlı değil; kısmi iade için return_items eklendi.
create table public.return_items (
  return_id uuid not null references public.returns (id) on delete cascade,
  order_item_id uuid not null references public.order_items (id) on delete cascade,
  quantity int not null check (quantity > 0),
  primary key (return_id, order_item_id)
);

-- ---------------------------------------------------------------------
-- İçerik, bildirim, ayarlar, denetim
-- ---------------------------------------------------------------------
create table public.banners (
  id uuid primary key default gen_random_uuid(),
  placement text not null default 'home_hero',
  image_url text not null,
  image_url_mobile text,
  alt_text text not null,
  title text,
  link_type public.banner_link_type not null default 'none',
  link_target text,
  starts_at timestamptz,
  ends_at timestamptz,
  sort_order int not null default 0,
  is_active boolean not null default false
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  payload jsonb not null default '{}',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

create table public.push_tokens (
  token text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  platform text not null check (platform in ('ios','android')),
  updated_at timestamptz not null default now()
);

-- Tek satırlık mağaza ayarları (§11: yeniden yayın gerektirmeden değişir)
create table public.store_settings (
  id boolean primary key default true check (id),
  free_shipping_threshold_kurus integer not null default 100000,
  shipping_fee_kurus integer not null default 4900,
  return_window_days int not null default 14,
  updated_at timestamptz not null default now()
);
insert into public.store_settings default values;

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id text,
  diff jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_entity_idx on public.audit_logs (entity, entity_id, created_at desc);
