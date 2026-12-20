-- =====================================================================
-- Faz 2 · Katalog okuma API'si (spec §5.2–§5.6)
--   * product_cards: liste/kart görünümü (RLS'e tabi: security_invoker)
--   * search_products: Türkçe duyarlı, yazım hatasına toleranslı arama (pg_trgm)
--   * search_suggestions: yazarken öneriler
--   * product_review_stats: puan dağılımı ve kalıp geri bildirimi
-- =====================================================================

create extension if not exists pg_trgm with schema extensions;

-- Türkçe normalizasyon. packages/domain/src/catalog/search-normalize.ts ile birebir aynı (testli).
create or replace function public.tr_normalize(input text)
returns text
language sql immutable parallel safe
set search_path = ''
as $$
  select btrim(regexp_replace(
    lower(translate(coalesce(input, ''), 'İIŞĞÜÖÇışğüöçÂâÎîÛû', 'iisguocisguocaaiiuu')),
    '\s+', ' ', 'g'
  ));
$$;

-- Renk ailesi: filtrede "renk" seçimi için (renk adları serbest, aileler sabit).
alter table public.product_colors
  add column family text not null default 'multi'
  check (family in ('white','cream','beige','pink','blue','navy','green','yellow','gray','red','brown','multi'));

-- Satış adedi: sipariş tablosu anonim kullanıcıya kapalı olduğundan "çok satanlar" sıralaması
-- için sayaç üründe tutulur. Ödeme onayı fonksiyonu (Faz 3) artırır.
alter table public.products add column sold_count integer not null default 0 check (sold_count >= 0);

-- Arama metni: Türkçe normalize edilmiş ad + marka + açıklama + kumaş.
alter table public.products drop column search_text;
alter table public.products add column search_norm text generated always as (
  public.tr_normalize(name || ' ' || brand || ' ' || description || ' ' || fabric_composition)
) stored;
create index products_search_trgm_idx on public.products
  using gin (search_norm extensions.gin_trgm_ops);

alter table public.store_settings
  add column popular_searches text[] not null default '{body,tulum,organik,pijama,hırka,yenidoğan seti}';

-- Kategori ve tüm üst kategorileri (alt kategorideki ürün üst kategoride de listelenir).
create or replace function public.category_lineage(cat_id uuid)
returns uuid[]
language sql stable
set search_path = ''
as $$
  with recursive up as (
    select c.id, c.parent_id, 0 as depth from public.categories c where c.id = cat_id
    union all
    select c.id, c.parent_id, up.depth + 1 from public.categories c join up on c.id = up.parent_id
    where up.depth < 10
  )
  select coalesce(array_agg(id), '{}') from up;
$$;

-- ---------------------------------------------------------------------
-- Ürün kartı görünümü
-- security_invoker: sorgulayanın RLS'i uygulanır → pasif ürünler müşteriye görünmez.
-- ---------------------------------------------------------------------
create or replace view public.product_cards
with (security_invoker = true)
as
with v as (
  select
    pv.product_id,
    min(coalesce(pv.price_override_kurus, p.price_kurus)) as min_price,
    sum(pv.stock_qty)::int as total_stock,
    array_agg(distinct pv.size order by pv.size) as sizes,
    coalesce(array_agg(distinct pv.size order by pv.size) filter (where pv.stock_qty > 0), '{}') as sizes_in_stock
  from public.product_variants pv
  join public.products p on p.id = pv.product_id
  where pv.is_active
  group by pv.product_id
),
col as (
  select
    pc.product_id,
    jsonb_agg(jsonb_build_object('id', pc.id, 'name', pc.name, 'hex', pc.hex) order by pc.sort_order, pc.name) as colors,
    array_agg(distinct pc.family) as color_families,
    count(*)::int as color_count
  from public.product_colors pc
  group by pc.product_id
),
img as (
  select distinct on (pi.product_id) pi.product_id, pi.url, pi.alt_text, pi.blurhash
  from public.product_images pi
  order by pi.product_id, pi.sort_order
),
rev as (
  select r.product_id, round(avg(r.rating)::numeric, 1) as rating_avg, count(*)::int as rating_count
  from public.reviews r
  where r.status = 'approved'
  group by r.product_id
)
select
  p.id,
  p.slug,
  p.name,
  p.brand,
  p.category_id,
  c.slug as category_slug,
  public.category_lineage(p.category_id) as category_ids,
  -- Demo görseli olmayan ürünler için çizim türü (spec §1.2: sade ürün çizimleri)
  coalesce(
    substring(c.slug from '(body|tulum|sweatshirt|pantolon|elbise|mont|pijama|t-shirt|sapka|corap|bandana|battaniye)$'),
    case when c.slug like '%set%' then 'set' end,
    'body'
  ) as art_kind,
  p.gender,
  p.closure_type,
  p.safety_tags,
  p.fit_type,
  coalesce(v.min_price, p.price_kurus) as price_kurus,
  p.compare_at_kurus,
  case when p.compare_at_kurus > coalesce(v.min_price, p.price_kurus)
    then floor((p.compare_at_kurus - coalesce(v.min_price, p.price_kurus)) * 100.0 / p.compare_at_kurus)::int
    else 0 end as discount_percent,
  p.created_at,
  img.url as image_url,
  img.alt_text as image_alt,
  img.blurhash,
  coalesce(col.colors, '[]'::jsonb) as colors,
  coalesce(col.color_families, '{}') as color_families,
  coalesce(col.color_count, 0) as color_count,
  coalesce(v.sizes, '{}') as sizes,
  coalesce(v.sizes_in_stock, '{}') as sizes_in_stock,
  coalesce(v.total_stock, 0) as total_stock,
  coalesce(rev.rating_avg, 0) as rating_avg,
  coalesce(rev.rating_count, 0) as rating_count,
  p.sold_count,
  p.is_demo,
  p.search_norm
from public.products p
join public.categories c on c.id = p.category_id
left join v on v.product_id = p.id
left join col on col.product_id = p.id
left join img on img.product_id = p.id
left join rev on rev.product_id = p.id;

grant select on public.product_cards to anon, authenticated;

-- ---------------------------------------------------------------------
-- Arama (spec §5.4). Sonuç kümesi product_cards satırlarıdır; istemci aynı filtre ve
-- sıralamayı üstüne zincirleyebilir (PostgREST).
-- ---------------------------------------------------------------------
create or replace function public.search_products(q text)
returns setof public.product_cards
language sql stable
set search_path = public, extensions
-- Yazım hatası toleransı: "pjama" → pijama, "tulmu" → tulum (testli)
set pg_trgm.word_similarity_threshold = 0.4
as $$
  with nq as (select public.tr_normalize(left(q, 80)) as v)
  select pc.*
  from public.product_cards pc, nq
  where nq.v <> ''
    and (pc.search_norm like '%' || nq.v || '%' or nq.v <% pc.search_norm)
  order by (public.tr_normalize(pc.name) like '%' || nq.v || '%') desc,
    (pc.search_norm like '%' || nq.v || '%') desc, word_similarity(nq.v, pc.search_norm) desc, pc.created_at desc;
$$;

-- Yazarken öneriler: ürün adları ve kategoriler (en fazla 8).
create or replace function public.search_suggestions(q text)
returns jsonb
language sql stable
set search_path = public, extensions
set pg_trgm.word_similarity_threshold = 0.4
as $$
  with nq as (select public.tr_normalize(left(q, 80)) as v),
  cats as (
    select 'category' as kind,
      case when parent.name_tr is null then c.name_tr else parent.name_tr || ' · ' || c.name_tr end as label,
      c.slug, similarity(public.tr_normalize(c.name_tr), nq.v) as score
    from public.categories c left join public.categories parent on parent.id = c.parent_id, nq
    where nq.v <> '' and (public.tr_normalize(c.name_tr) like '%' || nq.v || '%' or nq.v <% public.tr_normalize(c.name_tr))
    order by score desc limit 3
  ),
  prods as (
    select 'product' as kind, p.name as label, p.slug, word_similarity(nq.v, p.search_norm) as score
    from public.products p, nq
    where nq.v <> '' and (p.search_norm like '%' || nq.v || '%' or nq.v <% p.search_norm)
    order by score desc limit 5
  )
  select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'label', label, 'slug', slug) order by kind, score desc), '[]')
  from (select * from cats union all select * from prods) s;
$$;

grant execute on function public.search_products(text) to anon, authenticated;
grant execute on function public.search_suggestions(text) to anon, authenticated;
grant execute on function public.tr_normalize(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Yorum istatistikleri (PDP: ortalama, dağılım, kalıp özeti; spec §5.5)
-- ---------------------------------------------------------------------
create or replace view public.product_review_stats
with (security_invoker = true)
as
select
  r.product_id,
  count(*)::int as review_count,
  round(avg(r.rating)::numeric, 1) as rating_avg,
  count(*) filter (where r.rating = 5)::int as r5,
  count(*) filter (where r.rating = 4)::int as r4,
  count(*) filter (where r.rating = 3)::int as r3,
  count(*) filter (where r.rating = 2)::int as r2,
  count(*) filter (where r.rating = 1)::int as r1,
  count(*) filter (where r.fit_feedback = 'small')::int as fit_small,
  count(*) filter (where r.fit_feedback = 'true_to_size')::int as fit_true,
  count(*) filter (where r.fit_feedback = 'large')::int as fit_large
from public.reviews r
where r.status = 'approved'
group by r.product_id;

grant select on public.product_review_stats to anon, authenticated;
