-- =====================================================================
-- Demo verisi (spec §1.2: tüm veriler örnektir, is_demo = true)
-- Kategori ağacı: spec §1.1. Ürünler Faz 2'de genişletilecek.
-- =====================================================================

-- Üst kategoriler
insert into public.categories (slug, name_tr, icon, sort_order) values
  ('yenidogan',    'Yenidoğan',    'baby',      10),
  ('kiz-bebek',    'Kız bebek',    'flower',    20),
  ('erkek-bebek',  'Erkek bebek',  'sailboat',  30),
  ('unisex-bebek', 'Unisex bebek', 'cloud',     40),
  ('kiz-cocuk',    'Kız çocuk',    'sparkles',  50),
  ('erkek-cocuk',  'Erkek çocuk',  'rocket',    60),
  ('aksesuar',     'Aksesuar',     'shirt',     70),
  ('hediye-setleri','Hediye setleri','gift',    80);

-- Bebek alt kategorileri (kız / erkek / unisex için aynı küme)
insert into public.categories (parent_id, slug, name_tr, sort_order)
select p.id, p.slug || '-' || c.slug, c.name_tr, c.sort_order
from public.categories p
cross join (values
  ('body', 'Body', 10), ('tulum', 'Tulum', 20), ('sweatshirt', 'Sweatshirt', 30),
  ('pantolon', 'Pantolon', 40), ('elbise', 'Elbise', 50), ('mont', 'Mont', 60), ('pijama', 'Pijama', 70)
) as c(slug, name_tr, sort_order)
where p.slug in ('kiz-bebek', 'erkek-bebek', 'unisex-bebek')
  and not (p.slug = 'erkek-bebek' and c.slug = 'elbise');

-- Çocuk (1–3 yaş) alt kategorileri
insert into public.categories (parent_id, slug, name_tr, sort_order)
select p.id, p.slug || '-' || c.slug, c.name_tr, c.sort_order
from public.categories p
cross join (values
  ('t-shirt', 'T-shirt', 10), ('pantolon', 'Pantolon', 20), ('elbise', 'Elbise', 30),
  ('mont', 'Mont', 40), ('pijama', 'Pijama', 50)
) as c(slug, name_tr, sort_order)
where p.slug in ('kiz-cocuk', 'erkek-cocuk')
  and not (p.slug = 'erkek-cocuk' and c.slug = 'elbise');

-- Aksesuar ve hediye setleri
insert into public.categories (parent_id, slug, name_tr, sort_order)
select p.id, v.slug, v.name_tr, v.sort_order
from public.categories p
join (values
  ('aksesuar', 'aksesuar-sapka', 'Şapka', 10),
  ('aksesuar', 'aksesuar-corap', 'Çorap', 20),
  ('aksesuar', 'aksesuar-bandana', 'Bandana', 30),
  ('aksesuar', 'aksesuar-battaniye', 'Battaniye', 40),
  ('hediye-setleri', 'yenidogan-seti', 'Yenidoğan seti', 10),
  ('hediye-setleri', 'kislik-set', 'Kışlık set', 20),
  ('hediye-setleri', 'bayram-seti', 'Bayram seti', 30)
) as v(parent, slug, name_tr, sort_order) on v.parent = p.slug;

-- Örnek ürünler (data/templates/*.csv ile aynı)
with cat as (select id from public.categories where slug = 'unisex-bebek-body')
insert into public.products (slug, name, description, category_id, fabric_composition, closure_type,
  has_cords, wash_temp_c, care_codes, safety_tags, fit_type, gender, origin_country, price_kurus, is_active)
select 'organik-pamuk-body', 'Organik pamuk body', 'Organik pamuktan, yumuşak dokulu body. Her gün için.',
  cat.id, '%100 organik pamuk', 'snap', false, 30,
  '{wash_30,no_bleach,tumble_low,iron_low}', '{skin_friendly,organic,buttonless}', 'regular', 'unisex', 'TR', 34990, true
from cat;

with cat as (select id from public.categories where slug = 'unisex-bebek-tulum')
insert into public.products (slug, name, description, category_id, fabric_composition, closure_type,
  has_cords, wash_temp_c, care_codes, safety_tags, fit_type, usage_warning, gender, origin_country,
  price_kurus, compare_at_kurus, is_active)
select 'kapusonlu-tulum', 'Kapüşonlu tulum', 'Fermuarlı, kapüşonlu kışlık tulum. Kolay giydirilir.',
  cat.id, '%80 pamuk %20 polyester', 'zipper', false, 30,
  '{wash_30,no_bleach,no_tumble,iron_low}', '{skin_friendly}', 'relaxed',
  'Fermuar ucu çeneye değmeyecek şekilde kapatılmalıdır.', 'unisex', 'TR', 74990, 89990, true
from cat;

insert into public.product_colors (product_id, name, hex, sort_order)
select id, 'Buz mavisi', '#CFE3EE', 0 from public.products where slug = 'organik-pamuk-body'
union all
select id, 'Krem', '#EFE6D8', 0 from public.products where slug = 'kapusonlu-tulum';

insert into public.product_variants (product_id, color_id, sku, size, stock_qty, chest_cm, length_cm, sleeve_cm)
select c.product_id, c.id, v.sku, v.size::public.size_code, v.qty, v.chest, v.len, v.sleeve
from public.product_colors c
join public.products p on p.id = c.product_id
join (values
  ('organik-pamuk-body', 'TB-BODY01-MAV-0-3M', '0-3m', 12, 22, 36, 18),
  ('organik-pamuk-body', 'TB-BODY01-MAV-3-6M', '3-6m', 2, 24, 40, 20),
  ('organik-pamuk-body', 'TB-BODY01-MAV-6-9M', '6-9m', 0, 26, 44, 22),
  ('kapusonlu-tulum', 'TB-TULUM01-KRM-6-9M', '6-9m', 0, 28, 58, 26),
  ('kapusonlu-tulum', 'TB-TULUM01-KRM-9-12M', '9-12m', 7, 30, 62, 28)
) as v(slug, sku, size, qty, chest, len, sleeve) on v.slug = p.slug;

insert into public.product_certificates (product_id, kind, title, is_demo)
select id, 'conformity', 'Uygunluk belgesi (Demo)', true from public.products;
