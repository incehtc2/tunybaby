-- =====================================================================
-- Demo verisi (spec §1.2: tüm veriler örnektir, is_demo = true)
-- Kategori ağacı: spec §1.1. Stoklar SKU’dan deterministik türetilir: her kurulumda aynı rozetler.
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

-- ---------------------------------------------------------------------
-- Ürünler. Ton: premium, kısa, ünlemsiz (spec §18).
-- ---------------------------------------------------------------------
insert into public.products (slug, name, description, long_description, category_id, gender, fabric_composition,
  closure_type, has_cords, wash_temp_c, care_codes, safety_tags, fit_type, usage_warning, origin_country, model_info,
  price_kurus, compare_at_kurus, sold_count, is_active, created_at)
select d.slug, d.name, d.descr, d.long_descr, c.id, d.gender::public.product_gender, d.fabric,
  d.closure::public.closure_type, d.cords, d.wash, d.care::text[], d.safety::text[], d.fit::public.fit_type, d.warning, 'TR', d.model,
  d.price, d.compare_at, d.sold, true, now() - make_interval(days => d.age_days)
from (values
  ('organik-pamuk-body', 'Organik pamuk body', 'Organik pamuktan, yumuşak dokulu body. Her gün için.',
   'Omuzdan çıtçıtlı yaka giydirmeyi kolaylaştırır. Yan dikişler cilde temas etmeyecek şekilde dışa alınmıştır.',
   'unisex-bebek-body', 'unisex', '%100 organik pamuk', 'snap', false, 30, '{wash_30,no_bleach,tumble_low,iron_low}', '{skin_friendly,organic,buttonless}', 'regular', null, 'Model 62 cm, 3–6 ay bedeni giyiyor.', 34990, null, 420, 5),
  ('kapusonlu-tulum', 'Kapüşonlu tulum', 'Fermuarlı, kapüşonlu kışlık tulum. Kolay giydirilir.',
   'İçi yumuşak şardonlu. Çift yönlü fermuar bez değişimini hızlandırır.',
   'unisex-bebek-tulum', 'unisex', '%80 pamuk %20 polyester', 'zipper', false, 30, '{wash_30,no_bleach,no_tumble,iron_low}', '{skin_friendly}', 'relaxed', 'Fermuar ucu çeneye değmeyecek şekilde kapatılmalıdır.', null, 74990, 89990, 310, 12),
  ('fistolu-elbise', 'Fistolu elbise', 'Nefes alan pamuktan, yakası fistolu elbise.',
   'Sırttan çıtçıtlı kapama. Altında aynı kumaştan külot vardır.',
   'kiz-bebek-elbise', 'girl', '%100 pamuk', 'back_closure', false, 30, '{wash_30,no_bleach,tumble_low,iron_low}', '{skin_friendly,buttonless}', 'regular', null, null, 54990, null, 180, 3),
  ('cizgili-sweatshirt', 'Çizgili sweatshirt', 'Yumuşak dokulu, çizgili sweatshirt. Katmanlı giyime uygun.',
   null, 'erkek-bebek-sweatshirt', 'boy', '%95 pamuk %5 elastan', 'snap', false, 30, '{wash_30,no_bleach,tumble_low,iron_low}', '{skin_friendly}', 'regular', null, null, 44990, null, 140, 40),
  ('rahat-pantolon', 'Rahat pantolon', 'Lastikli belli, bezle uyumlu pantolon.',
   null, 'unisex-bebek-pantolon', 'unisex', '%100 organik pamuk', 'none', false, 30, '{wash_30,no_bleach,tumble_low,iron_low}', '{skin_friendly,organic,buttonless}', 'relaxed', null, null, 29990, 37990, 260, 60),
  ('kapitone-mont-pudra', 'Kapitone mont', 'Hafif ve sıcak tutan kapitone mont.',
   'Kapüşonu çıkarılabilir. Bilekler içten ribanalı.',
   'kiz-bebek-mont', 'girl', 'Dış %100 polyester, astar %100 pamuk', 'zipper', false, 30, '{wash_30,no_bleach,no_tumble,no_iron}', '{}', 'relaxed', null, null, 119990, null, 95, 8),
  ('kapitone-mont-lacivert', 'Kapitone mont', 'Hafif ve sıcak tutan kapitone mont.',
   'Kapüşonu çıkarılabilir. Bilekler içten ribanalı.',
   'erkek-bebek-mont', 'boy', 'Dış %100 polyester, astar %100 pamuk', 'zipper', false, 30, '{wash_30,no_bleach,no_tumble,no_iron}', '{}', 'relaxed', null, null, 119990, 139990, 88, 8),
  ('muslin-pijama-takimi', 'Müslin pijama takımı', 'Dört kat müslinden, nefes alan pijama takımı.',
   null, 'unisex-bebek-pijama', 'unisex', '%100 organik pamuk müslin', 'snap', false, 40, '{wash_40,no_bleach,tumble_low,iron_low}', '{skin_friendly,organic}', 'regular', null, null, 49990, null, 230, 90),
  ('yenidogan-zibin-seti', 'Yenidoğan zıbın seti', 'Zıbın, pantolon ve şapkadan oluşan ilk gün seti.',
   'Önden bağlamalı yerine çıtçıtlı zıbın: ip ve bağcık yok.',
   'yenidogan', 'unisex', '%100 organik pamuk', 'snap', false, 40, '{wash_40,no_bleach,tumble_low,iron_low}', '{skin_friendly,organic,buttonless}', 'regular', null, null, 64990, null, 350, 15),
  ('citcitli-body-uclu-pudra', 'Çıtçıtlı body, 3’lü', 'Günlük kullanım için üç body bir arada.',
   null, 'kiz-bebek-body', 'girl', '%100 pamuk', 'snap', false, 40, '{wash_40,no_bleach,tumble_low,iron_low}', '{skin_friendly,buttonless}', 'regular', null, null, 59990, 69990, 500, 100),
  ('citcitli-body-uclu-mavi', 'Çıtçıtlı body, 3’lü', 'Günlük kullanım için üç body bir arada.',
   null, 'erkek-bebek-body', 'boy', '%100 pamuk', 'snap', false, 40, '{wash_40,no_bleach,tumble_low,iron_low}', '{skin_friendly,buttonless}', 'regular', null, null, 59990, null, 470, 100),
  ('penye-tshirt', 'Penye t-shirt', 'Yumuşak penyeden, bisiklet yaka t-shirt.',
   null, 'erkek-cocuk-t-shirt', 'boy', '%100 pamuk penye', 'none', false, 30, '{wash_30,no_bleach,tumble_low,iron_low}', '{skin_friendly,buttonless}', 'regular', null, 'Model 92 cm, 2–3 yaş bedeni giyiyor.', 24990, null, 390, 20),
  ('firfirli-tshirt', 'Fırfırlı t-shirt', 'Omuzları fırfırlı, yumuşak penye t-shirt.',
   null, 'kiz-cocuk-t-shirt', 'girl', '%100 pamuk penye', 'none', false, 30, '{wash_30,no_bleach,tumble_low,iron_low}', '{skin_friendly,buttonless}', 'regular', null, null, 24990, null, 330, 2),
  ('kadife-elbise', 'Kadife elbise', 'Özel günler için yumuşak kadife elbise.',
   null, 'kiz-cocuk-elbise', 'girl', '%92 pamuk %8 elastan kadife', 'back_closure', false, 30, '{wash_30,hand_wash,no_bleach,no_tumble,iron_low}', '{}', 'regular', null, null, 69990, 84990, 120, 25),
  ('jogger-pantolon', 'Jogger pantolon', 'Paçası lastikli, rahat jogger.',
   null, 'erkek-cocuk-pantolon', 'boy', '%100 pamuk', 'none', true, 30, '{wash_30,no_bleach,tumble_low,iron_low}', '{skin_friendly}', 'relaxed', 'Bel bağcığı çocuğun boynuna ulaşmayacak şekilde bağlanmalıdır.', null, 34990, null, 210, 45),
  ('kapusonlu-mont-cocuk', 'Kapüşonlu mont', 'Su itici dış yüzeyli, polar astarlı mont.',
   null, 'kiz-cocuk-mont', 'girl', 'Dış %100 polyester, astar %100 polyester polar', 'zipper', false, 30, '{wash_30,no_bleach,no_tumble,no_iron}', '{}', 'relaxed', null, null, 139990, null, 70, 6),
  ('yildizli-pijama', 'Yıldızlı pijama', 'Uzun kollu, yıldız desenli pijama takımı.',
   null, 'erkek-cocuk-pijama', 'boy', '%100 pamuk', 'none', false, 40, '{wash_40,no_bleach,tumble_low,iron_low}', '{skin_friendly,buttonless}', 'regular', null, null, 44990, null, 160, 70),
  ('bulutlu-pijama', 'Bulutlu pijama', 'Bulut desenli, yumuşak pijama takımı.',
   null, 'kiz-cocuk-pijama', 'girl', '%100 pamuk', 'none', false, 40, '{wash_40,no_bleach,tumble_low,iron_low}', '{skin_friendly,buttonless}', 'regular', null, null, 44990, null, 240, 50),
  ('orgu-sapka', 'Örgü şapka', 'Yumuşak örgü, kulakları örten şapka.',
   null, 'aksesuar-sapka', 'unisex', '%100 pamuk örgü', 'none', false, 30, '{hand_wash,no_bleach,no_tumble,dry_flat}', '{skin_friendly,buttonless}', null, null, null, 17990, null, 280, 30),
  ('kaydirmaz-corap-uclu', 'Kaydırmaz çorap, 3’lü', 'Tabanı kaydırmaz noktalı, ilk adımlara uygun çorap.',
   null, 'aksesuar-corap', 'unisex', '%80 pamuk %18 poliamid %2 elastan', 'none', false, 30, '{wash_30,no_bleach,tumble_low}', '{skin_friendly}', null, null, null, 14990, null, 610, 35),
  ('muslin-bandana', 'Müslin bandana', 'Ağız suyunu tutan, çift kat müslin bandana.',
   null, 'aksesuar-bandana', 'unisex', '%100 organik pamuk müslin', 'snap', false, 40, '{wash_40,no_bleach,tumble_low}', '{skin_friendly,organic}', null, 'Uyku sırasında çıkarılmalıdır.', null, 12990, null, 300, 18),
  ('orgu-hirka', 'Örgü hırka', 'Düğmesiz, çıtçıtlı örgü hırka.',
   null, 'kiz-bebek-sweatshirt', 'girl', '%100 pamuk örgü', 'snap', false, 30, '{hand_wash,no_bleach,no_tumble,dry_flat}', '{skin_friendly,buttonless}', 'regular', null, null, 54990, null, 150, 1),
  ('yenidogan-hediye-seti', 'Yenidoğan hediye seti', 'Body, tulum, şapka ve çoraptan oluşan hediye kutusu.',
   'Hediye paketiyle gönderilir. Kutu geri dönüştürülmüş kartondandır.',
   'yenidogan-seti', 'unisex', '%100 organik pamuk', 'snap', false, 40, '{wash_40,no_bleach,tumble_low,iron_low}', '{skin_friendly,organic,buttonless}', 'regular', null, null, 109990, null, 190, 10),
  ('kislik-set', 'Kışlık set', 'Tulum, şapka ve eldivenden oluşan kışlık set.',
   null, 'kislik-set', 'unisex', '%80 pamuk %20 polyester', 'zipper', false, 30, '{wash_30,no_bleach,no_tumble,iron_low}', '{skin_friendly}', 'relaxed', null, null, 129990, 149990, 85, 14),
  ('bayram-seti', 'Bayram seti', 'Gömlek görünümlü body ve pantolondan oluşan bayram seti.',
   null, 'bayram-seti', 'boy', '%100 pamuk', 'snap', false, 30, '{wash_30,no_bleach,tumble_low,iron_low}', '{buttonless}', 'regular', null, null, 99990, null, 60, 120),
  -- Faz 6: demo görsellerine göre eklenen ürünler (data/images/manifest.json)
  ('firfir-yakali-tulum', 'Fırfır yakalı tulum', 'Çiçek desenli, fırfır yakalı patikli tulum.',
   'Önden çıtçıtlı; bez değişimi için bacak içi de açılır. Saç bandı hediye.',
   'kiz-bebek-tulum', 'girl', '%100 organik pamuk', 'snap', false, 40, '{wash_40,no_bleach,tumble_low,iron_low}', '{skin_friendly,organic,buttonless}', 'regular', null, null, 59990, null, 260, 9),
  ('hastane-cikisi-seti', 'Hastane çıkışı seti', 'Zıbın, body, pantolon, şapka, eldiven, önlük ve battaniyeden oluşan set.',
   'İlk günler için her şey tek kutuda. Bağcıksız zıbın, tırnak eldiveni ve örgü battaniye.',
   'yenidogan-seti', 'unisex', '%100 organik pamuk', 'snap', false, 40, '{wash_40,no_bleach,tumble_low,iron_low}', '{skin_friendly,organic,buttonless}', 'regular', null, null, 149990, null, 140, 4),
  ('tembel-hayvan-zibin-seti', 'Tembel hayvan desenli zıbın seti', 'Nakışlı battaniye, zıbın, pantolon, şapka, önlük ve peluş oyuncak.',
   'Uyku temalı nakışlar. Peluş oyuncak 0 ay ve üzeri için uygundur.',
   'yenidogan', 'unisex', '%100 pamuk', 'snap', false, 40, '{wash_40,no_bleach,tumble_low,iron_low}', '{skin_friendly,buttonless}', 'regular', null, null, 119990, 139990, 75, 11),
  ('orgu-kazak-kadife-pantolon', 'Örgü kazak ve kadife pantolon', 'Omzu düğmeli örgü kazak ve lastikli kadife pantolon.',
   'Kazak omzundan açılır, başa kolay geçer. Pantolonun beli lastikli.',
   'erkek-cocuk-pantolon', 'boy', 'Kazak %100 pamuk örgü, pantolon %100 pamuk kadife', 'button', true, 30, '{wash_30,no_bleach,no_tumble,dry_flat}', '{skin_friendly}', 'relaxed', 'Bel bağcığı çocuğun boynuna ulaşmayacak şekilde bağlanmalıdır.', 'Model 92 cm, 2–3 yaş bedeni giyiyor.', 89990, null, 110, 7),
  ('salopet-takimi', 'Salopet takımı', 'Keten görünümlü salopet, ekose gömlek ve uzun kollu body.',
   'Salopet askıları ayarlanabilir; yanlardan düğmeli.',
   'erkek-cocuk-pantolon', 'boy', '%100 pamuk', 'button', false, 30, '{wash_30,no_bleach,tumble_low,iron_low}', '{skin_friendly}', 'relaxed', null, null, 94990, 109990, 90, 16),
  ('nakisli-muslin-elbise', 'Nakışlı müslin elbise', 'Göğsü nakışlı, fırfır kollu müslin elbise.',
   'Krem örgü hırka ve külotlu çorapla kombinlenebilir.',
   'kiz-cocuk-elbise', 'girl', '%100 organik pamuk müslin', 'back_closure', false, 30, '{wash_30,no_bleach,tumble_low,iron_low}', '{skin_friendly,organic}', 'regular', null, 'Model 88 cm, 18–24 ay bedeni giyiyor.', 69990, null, 170, 6),
  ('muslin-tulum', 'Müslin tulum', 'Bebe yakalı, kısa kollu müslin tulum.',
   'İki kat müslin; yaz için nefes alır. Bacak uçları lastikli.',
   'unisex-bebek-tulum', 'unisex', '%100 organik pamuk müslin', 'snap', false, 30, '{wash_30,no_bleach,tumble_low,iron_low}', '{skin_friendly,organic,buttonless}', 'regular', null, null, 54990, null, 230, 13),
  ('muslin-askili-takim', 'Müslin askılı takım', 'Kısa kollu müslin gömlek ve askılı şort.',
   'Askılar çıkarılabilir; şortun beli içten lastikli.',
   'erkek-bebek-pantolon', 'boy', '%100 organik pamuk müslin', 'button', false, 30, '{wash_30,no_bleach,tumble_low,iron_low}', '{skin_friendly,organic}', 'regular', null, null, 64990, 74990, 150, 19),
  ('muslin-gomlek-etek', 'Müslin gömlek ve etek takımı', 'Bebe yakalı müslin gömlek ve lastikli etek.',
   'Fistolu kenarlar, ahşap görünümlü düğmeler.',
   'kiz-bebek-elbise', 'girl', '%100 organik pamuk müslin', 'button', false, 30, '{wash_30,no_bleach,tumble_low,iron_low}', '{skin_friendly,organic}', 'regular', null, null, 62990, null, 120, 22)
) as d(slug, name, descr, long_descr, cat, gender, fabric, closure, cords, wash, care, safety, fit, warning, model,
       price, compare_at, sold, age_days)
join public.categories c on c.slug = d.cat;

-- Renkler
insert into public.product_colors (product_id, name, hex, family, sort_order)
select p.id, x.name, x.hex, x.family, x.ord
from (values
  ('organik-pamuk-body', 'Buz mavisi', '#CFE3EE', 'blue', 0), ('organik-pamuk-body', 'Krem', '#EFE6D8', 'cream', 1), ('organik-pamuk-body', 'Adaçayı', '#C5D9C0', 'green', 2),
  ('kapusonlu-tulum', 'Krem', '#EFE6D8', 'cream', 0), ('kapusonlu-tulum', 'Gri melanj', '#C9C6C1', 'gray', 1),
  ('fistolu-elbise', 'Pudra', '#F2C9CF', 'pink', 0), ('fistolu-elbise', 'Beyaz', '#FAFAF7', 'white', 1),
  ('cizgili-sweatshirt', 'Lacivert', '#2E3F5C', 'navy', 0), ('cizgili-sweatshirt', 'Krem', '#EFE6D8', 'cream', 1),
  ('rahat-pantolon', 'Bej', '#D9C7AE', 'beige', 0), ('rahat-pantolon', 'Gri melanj', '#C9C6C1', 'gray', 1),
  ('kapitone-mont-pudra', 'Pudra', '#F2C9CF', 'pink', 0), ('kapitone-mont-pudra', 'Krem', '#EFE6D8', 'cream', 1),
  ('kapitone-mont-lacivert', 'Lacivert', '#2E3F5C', 'navy', 0), ('kapitone-mont-lacivert', 'Adaçayı', '#C5D9C0', 'green', 1),
  ('muslin-pijama-takimi', 'Buz mavisi', '#CFE3EE', 'blue', 0), ('muslin-pijama-takimi', 'Hardal', '#E7C46A', 'yellow', 1),
  ('yenidogan-zibin-seti', 'Beyaz', '#FAFAF7', 'white', 0), ('yenidogan-zibin-seti', 'Krem', '#EFE6D8', 'cream', 1),
  ('citcitli-body-uclu-pudra', 'Pudra', '#F2C9CF', 'pink', 0),
  ('citcitli-body-uclu-mavi', 'Buz mavisi', '#CFE3EE', 'blue', 0),
  ('penye-tshirt', 'Adaçayı', '#C5D9C0', 'green', 0), ('penye-tshirt', 'Hardal', '#E7C46A', 'yellow', 1), ('penye-tshirt', 'Beyaz', '#FAFAF7', 'white', 2),
  ('penye-tshirt', 'Lacivert', '#2E3F5C', 'navy', 3), ('penye-tshirt', 'Bej', '#D9C7AE', 'beige', 4), ('penye-tshirt', 'Kiremit', '#C9734F', 'red', 5),
  ('firfirli-tshirt', 'Pudra', '#F2C9CF', 'pink', 0), ('firfirli-tshirt', 'Beyaz', '#FAFAF7', 'white', 1),
  ('kadife-elbise', 'Bordo', '#7A2E3A', 'red', 0), ('kadife-elbise', 'Lacivert', '#2E3F5C', 'navy', 1),
  ('jogger-pantolon', 'Gri melanj', '#C9C6C1', 'gray', 0), ('jogger-pantolon', 'Lacivert', '#2E3F5C', 'navy', 1),
  ('kapusonlu-mont-cocuk', 'Pudra', '#F2C9CF', 'pink', 0),
  ('yildizli-pijama', 'Lacivert', '#2E3F5C', 'navy', 0),
  ('bulutlu-pijama', 'Buz mavisi', '#CFE3EE', 'blue', 0),
  ('orgu-sapka', 'Krem', '#EFE6D8', 'cream', 0), ('orgu-sapka', 'Pudra', '#F2C9CF', 'pink', 1), ('orgu-sapka', 'Adaçayı', '#C5D9C0', 'green', 2),
  ('kaydirmaz-corap-uclu', 'Karışık', '#D9C7AE', 'multi', 0),
  ('muslin-bandana', 'Hardal', '#E7C46A', 'yellow', 0), ('muslin-bandana', 'Adaçayı', '#C5D9C0', 'green', 1),
  ('orgu-hirka', 'Krem', '#EFE6D8', 'cream', 0), ('orgu-hirka', 'Pudra', '#F2C9CF', 'pink', 1),
  ('yenidogan-hediye-seti', 'Beyaz', '#FAFAF7', 'white', 0),
  ('kislik-set', 'Gri melanj', '#C9C6C1', 'gray', 0), ('kislik-set', 'Krem', '#EFE6D8', 'cream', 1),
  ('bayram-seti', 'Beyaz', '#FAFAF7', 'white', 0),
  -- Faz 6: görsellere göre eklenen renkler
  ('muslin-pijama-takimi', 'Kiremit', '#C9734F', 'red', 2),
  ('kapitone-mont-lacivert', 'Karamel', '#C69C6D', 'brown', 2),
  ('firfir-yakali-tulum', 'Adaçayı', '#C5D9C0', 'green', 0), ('firfir-yakali-tulum', 'Pudra', '#F2C9CF', 'pink', 1),
  ('hastane-cikisi-seti', 'Pudra', '#F2C9CF', 'pink', 0), ('hastane-cikisi-seti', 'Buz mavisi', '#CFE3EE', 'blue', 1),
  ('tembel-hayvan-zibin-seti', 'Krem', '#EFE6D8', 'cream', 0),
  ('orgu-kazak-kadife-pantolon', 'Adaçayı', '#C5D9C0', 'green', 0),
  ('salopet-takimi', 'Kiremit', '#C9734F', 'red', 0),
  ('nakisli-muslin-elbise', 'Pudra', '#F2C9CF', 'pink', 0),
  ('muslin-tulum', 'Krem', '#EFE6D8', 'cream', 0),
  ('muslin-askili-takim', 'Krem', '#EFE6D8', 'cream', 0), ('muslin-askili-takim', 'Adaçayı', '#C5D9C0', 'green', 1),
  ('muslin-gomlek-etek', 'Hardal', '#E7C46A', 'yellow', 0)
) as x(slug, name, hex, family, ord)
join public.products p on p.slug = x.slug;

-- Varyantlar: renk × beden. Bedenler ürün grubuna göre (bebek / çocuk / aksesuar / yenidoğan).
-- Stok SKU'dan deterministik: bazıları 0 (stokta yok), bazıları 1–3 (son adet).
insert into public.product_variants (product_id, color_id, sku, size, stock_qty, chest_cm, length_cm, sleeve_cm)
select p.id, pc.id,
  'TB-' || upper(left(md5(p.slug), 6)) || '-' ||
    upper(left(regexp_replace(public.tr_normalize(pc.name), '[^a-z]', '', 'g'), 3)) || '-' || upper(s.size::text),
  s.size,
  case when p.slug = 'tembel-hayvan-zibin-seti' then 0  -- tamamen tükenmiş ürün örneği (gri kart)
       when p.slug = 'nakisli-muslin-elbise' then case when s.ord = 4 and pc.sort_order = 0 then 2 else 0 end  -- "Son 2 adet" örneği
       else greatest(0, (abs(hashtext(p.slug || pc.name || s.size::text)) % 16) - 3) end,
  20 + s.ord * 2, 34 + s.ord * 5, 16 + s.ord * 2
from public.products p
join public.categories c on c.id = p.category_id
join public.product_colors pc on pc.product_id = p.id
join lateral (
  select sz.size::public.size_code as size, sz.ord
  from (values ('0-3m', 0), ('3-6m', 1), ('6-9m', 2), ('9-12m', 3), ('12-18m', 4), ('18-24m', 5), ('2-3y', 6)) sz(size, ord)
  where case
    when p.slug in ('yenidogan-zibin-seti', 'yenidogan-hediye-seti', 'hastane-cikisi-seti', 'tembel-hayvan-zibin-seti') then sz.ord <= 1
    when c.slug like '%-cocuk-%' then sz.ord >= 4
    when c.slug like 'aksesuar-%' then sz.ord <= 4
    else sz.ord <= 5
  end
) s on true;

-- Koleksiyonlar (spec §5.2: sezon koleksiyonları)
insert into public.collections (slug, title, subtitle, sort_order, is_active) values
  ('kis-koleksiyonu', 'Kış koleksiyonu', 'Sıcak tutan, hafif katmanlar.', 10, true),
  ('organik-seri', 'Organik seri', 'Sertifikalı organik pamuktan.', 20, true),
  ('ilk-gunler', 'İlk günler', 'Yenidoğan için temel parçalar.', 30, true),
  ('muslin-seckisi', 'Müslin seçkisi', 'Nefes alan müslin, yaz ve dört mevsim.', 40, true),
  ('kampanyali-urunler', 'Kampanyalı ürünler', 'İndirimli seçili parçalar.', 50, true);

insert into public.collection_products (collection_id, product_id, sort_order)
select col.id, p.id, row_number() over (partition by col.id order by p.sold_count desc)
from public.collections col
join public.products p on
  (col.slug = 'kis-koleksiyonu' and p.slug in ('kapusonlu-tulum', 'kapitone-mont-pudra', 'kapitone-mont-lacivert', 'kapusonlu-mont-cocuk', 'kislik-set', 'orgu-sapka', 'orgu-hirka'))
  or (col.slug = 'organik-seri' and 'organic' = any (p.safety_tags))
  or (col.slug = 'ilk-gunler' and p.slug in ('yenidogan-zibin-seti', 'organik-pamuk-body', 'citcitli-body-uclu-pudra', 'citcitli-body-uclu-mavi', 'yenidogan-hediye-seti', 'muslin-bandana', 'hastane-cikisi-seti', 'tembel-hayvan-zibin-seti'))
  or (col.slug = 'muslin-seckisi' and p.fabric_composition ilike '%müslin%')
  or (col.slug = 'kampanyali-urunler' and p.compare_at_kurus is not null);

-- Ana sayfa banner'ları (data/images/manifest.json ile aynı sıra ve bağlantılar).
-- Görsel adresleri aşağıdaki demo-images bölümünde atanır (GitHub'daki işlenmiş görseller).
-- `pnpm images:upload` çalıştırılırsa Supabase Storage adresleriyle değiştirilir.
insert into public.banners (placement, image_url, alt_text, title, link_type, link_target, sort_order, is_active) values
  ('home_hero', 'demo://organic', 'Krem odada oyuncak ayılarla duran iki çocuk, keten giysilerle', 'Yumuşak dokular, sakin günler', 'collection', 'organik-seri', 10, true),
  ('home_hero', 'demo://winter', 'Müslin mont seçkisi: pudra ve karamel kapitone mont giyen iki bebek', 'Kışa yumuşak bir başlangıç', 'collection', 'kis-koleksiyonu', 20, true),
  ('home_hero', 'demo://newborn', 'Hediye seti: müslin gömlekler, patik ve hediye kutusu', 'İlk günler için her şey', 'collection', 'ilk-gunler', 30, true),
  ('home_hero', 'demo://muslin', 'Müslin seçkisi: krem ve bej müslin giysili iki bebek', 'Müslin seçkisi', 'collection', 'muslin-seckisi', 40, true),
  ('home_hero', 'demo://sale', 'Kampanyalı koleksiyon: pastel müslin gömlekler, elbise ve patikler', 'Kampanyalı ürünler', 'collection', 'kampanyali-urunler', 50, true);

-- >>> demo-images (üretildi: pnpm images:seed — elle düzenlemeyin)
-- Kaynak: data/images/manifest.json. Adres öneki: https://raw.githubusercontent.com/incehtc2/tunybaby/main/data/images/demo/
insert into public.product_images (product_id, color_id, url, alt_text, width, height, sort_order)
select p.id, c.id, 'https://raw.githubusercontent.com/incehtc2/tunybaby/main/data/images/demo/' || x.file, x.alt, x.w, x.h, x.ord
from (values
  ('yenidogan-zibin-seti', 'Krem', 'products/yenidogan-zibin-seti-krem-1.webp', 'Yenidoğan zıbın seti, krem: çiçek desenli tulum, şapka, çorap ve battaniye', 864, 1152, 0),
  ('muslin-pijama-takimi', 'Hardal', 'products/muslin-pijama-takimi-hardal-1.webp', 'Müslin pijama takımı, hardal: kruvaze üst ve patikli alt', 864, 1152, 0),
  ('muslin-pijama-takimi', 'Kiremit', 'products/muslin-pijama-takimi-kiremit-1.webp', 'Müslin pijama takımı, kiremit: kruvaze üst ve patikli alt', 864, 1152, 1),
  ('fistolu-elbise', 'Pudra', 'products/fistolu-elbise-pudra-1.webp', 'Fistolu elbise, pudra: fırfır kollu müslin elbise ve külot', 768, 1024, 0),
  ('kapitone-mont-pudra', 'Pudra', 'products/kapitone-mont-pudra-pudra-1.webp', 'Kapitone mont, pudra: düğmeli kapitone mont giyen bebek', 768, 1024, 0),
  ('kapitone-mont-lacivert', 'Karamel', 'products/kapitone-mont-lacivert-karamel-1.webp', 'Kapitone mont, karamel: kapüşonlu kapitone mont giyen bebek', 768, 1024, 0),
  ('yenidogan-hediye-seti', 'Beyaz', 'products/yenidogan-hediye-seti-beyaz-1.webp', 'Yenidoğan hediye seti: kutuda müslin gömlekler ve örgü patik', 676, 901, 0),
  ('firfir-yakali-tulum', 'Adaçayı', 'products/firfir-yakali-tulum-adacayi-1.webp', 'Fırfır yakalı tulum, adaçayı: çiçek desenli tulum ve saç bandı', 864, 1152, 0),
  ('firfir-yakali-tulum', 'Pudra', 'products/firfir-yakali-tulum-pudra-1.webp', 'Fırfır yakalı tulum, pudra: çiçek desenli tulum ve saç bandı', 864, 1152, 1),
  ('hastane-cikisi-seti', 'Pudra', 'products/hastane-cikisi-seti-pudra-1.webp', 'Hastane çıkışı seti, pudra: zıbın, body, pantolon, şapka, eldiven, önlük ve battaniye', 864, 1152, 0),
  ('hastane-cikisi-seti', 'Buz mavisi', 'products/hastane-cikisi-seti-buz-mavisi-1.webp', 'Hastane çıkışı seti, buz mavisi: zıbın, body, tulum, şapka, eldiven, önlük ve battaniye', 864, 1152, 1),
  ('tembel-hayvan-zibin-seti', 'Krem', 'products/tembel-hayvan-zibin-seti-krem-1.webp', 'Tembel hayvan desenli zıbın seti, krem: battaniye, zıbın, şapka, önlük ve oyuncak', 900, 1200, 0),
  ('orgu-kazak-kadife-pantolon', 'Adaçayı', 'products/orgu-kazak-kadife-pantolon-adacayi-1.webp', 'Örgü kazak ve kadife pantolon, adaçayı kazak ve karamel pantolon', 864, 1152, 0),
  ('orgu-kazak-kadife-pantolon', 'Adaçayı', 'products/orgu-kazak-kadife-pantolon-adacayi-2.webp', 'Örgü kazak ve kadife pantolon giyen çocuk, bahçede', 864, 1152, 1),
  ('salopet-takimi', 'Kiremit', 'products/salopet-takimi-kiremit-1.webp', 'Salopet takımı, kiremit: salopet, ekose gömlek ve krem body', 864, 1152, 0),
  ('nakisli-muslin-elbise', 'Pudra', 'products/nakisli-muslin-elbise-pudra-1.webp', 'Nakışlı müslin elbise, pudra: elbise, krem hırka ve külotlu çorap', 864, 1152, 0),
  ('nakisli-muslin-elbise', 'Pudra', 'products/nakisli-muslin-elbise-pudra-2.webp', 'Nakışlı müslin elbise giyen çocuk', 864, 1152, 1),
  ('muslin-tulum', 'Krem', 'products/muslin-tulum-krem-1.webp', 'Müslin tulum, krem: bebe yaka kısa tulum ve bone', 768, 1024, 0),
  ('muslin-askili-takim', 'Krem', 'products/muslin-askili-takim-krem-1.webp', 'Müslin askılı takım, krem: kısa kollu gömlek ve askılı şort', 768, 1024, 0),
  ('muslin-askili-takim', 'Adaçayı', 'products/muslin-askili-takim-adacayi-1.webp', 'Müslin askılı takım, adaçayı gömlek ve hardal askılı şort', 707, 943, 1),
  ('muslin-gomlek-etek', 'Hardal', 'products/muslin-gomlek-etek-hardal-1.webp', 'Müslin gömlek ve etek takımı, hardal gömlek ve pudra etek', 768, 1024, 0)
) as x(slug, color, file, alt, w, h, ord)
join public.products p on p.slug = x.slug
join public.product_colors c on c.product_id = p.id and c.name = x.color;

update public.banners b set image_url = 'https://raw.githubusercontent.com/incehtc2/tunybaby/main/data/images/demo/' || x.desktop, image_url_mobile = 'https://raw.githubusercontent.com/incehtc2/tunybaby/main/data/images/demo/' || x.mobile, alt_text = x.alt
from (values
  ('organik-seri', 'banners/hero-desktop.webp', 'banners/hero-mobile.webp', 'Krem odada oyuncak ayılarla duran iki çocuk, keten giysilerle'),
  ('kis-koleksiyonu', 'banners/kis-desktop.webp', 'banners/kis-mobile.webp', 'Müslin mont seçkisi: pudra ve karamel kapitone mont giyen iki bebek'),
  ('ilk-gunler', 'banners/hediye-desktop.webp', 'banners/hediye-mobile.webp', 'Hediye seti: müslin gömlekler, patik ve hediye kutusu'),
  ('muslin-seckisi', 'banners/muslin-desktop.webp', 'banners/muslin-mobile.webp', 'Müslin seçkisi: krem ve bej müslin giysili iki bebek'),
  ('kampanyali-urunler', 'banners/kampanya-desktop.webp', 'banners/kampanya-mobile.webp', 'Kampanyalı koleksiyon: pastel müslin gömlekler, elbise ve patikler')
) as x(target, desktop, mobile, alt)
where b.placement = 'home_hero' and b.link_target = x.target;

update public.collections c set cover_url = 'https://raw.githubusercontent.com/incehtc2/tunybaby/main/data/images/demo/' || x.file, cover_alt = x.alt
from (values
  ('kis-koleksiyonu', 'collections/kis-koleksiyonu.webp', 'Kapitone mont giyen iki bebek'),
  ('organik-seri', 'collections/organik-seri.webp', 'Krem müslin gömlekler ve örgü patik'),
  ('ilk-gunler', 'collections/ilk-gunler.webp', 'Hediye seti: müslin gömlekler ve patik'),
  ('muslin-seckisi', 'collections/muslin-seckisi.webp', 'Krem ve bej müslin giysili iki bebek'),
  ('kampanyali-urunler', 'collections/kampanyali-urunler.webp', 'Pastel müslin gömlekler, elbise ve patikler')
) as x(slug, file, alt)
where c.slug = x.slug;

-- Fotoğrafı olmayan ürünler taslakta (karar 2026-12-21): mağazada yalnızca fotoğraflı ürünler görünür.
-- Panelden fotoğraf eklenip yayına alınabilir.
update public.products p set is_active = false
where not exists (select 1 from public.product_images i where i.product_id = p.id);
-- <<< demo-images

-- Yorumlar (demo, onaylı, doğrulanmış satın alma). Kalıp geri bildirimi ve çocuk ölçüleriyle (§1.1).
insert into public.reviews (product_id, rating, title, body, size, fit_feedback, child_height_cm, child_weight_kg,
  is_verified_purchase, status, created_at)
select p.id, r.rating, r.title, r.body, r.size::public.size_code, r.fit::public.fit_feedback, r.h, r.w, true, 'approved',
  now() - make_interval(days => r.ago)
from (values
  ('muslin-tulum', 5, 'Çok yumuşak', 'Yıkamadan sonra formunu korudu. Düğmeler sağlam.', '3-6m', 'true_to_size', 61, 6.2, 3),
  ('muslin-tulum', 5, 'Tam beden', 'Kızım 60 cm, 3–6 ay tam oldu.', '3-6m', 'true_to_size', 60, 5.9, 9),
  ('muslin-tulum', 4, 'Güzel kumaş', 'Biraz uzun geldi ama büyüyünce sorun olmaz.', '6-9m', 'large', 66, 7.1, 14),
  ('muslin-tulum', 5, 'Tekrar alacağım', 'Cildinde hiç kızarıklık yapmadı.', '0-3m', 'true_to_size', 54, 4.4, 20),
  ('muslin-tulum', 5, null, 'Renk fotoğraftaki gibi.', '3-6m', 'true_to_size', 59, 5.6, 25),
  ('muslin-tulum', 4, 'İyi', 'Kol ağzı biraz dar.', '6-9m', 'small', 70, 8.0, 31),
  ('muslin-tulum', 5, 'Kaliteli', 'Dikişler içe batmıyor.', '9-12m', 'true_to_size', 76, 9.4, 40),
  ('kapitone-mont-pudra', 5, 'Sıcak tutuyor', 'Fermuar çok pratik, kapüşonu da çıkarılabiliyor.', '6-9m', 'true_to_size', 70, 8.3, 4),
  ('kapitone-mont-pudra', 4, 'Bol kalıp', 'Bir beden küçük alınabilir.', '9-12m', 'large', 74, 9.0, 11),
  ('kapitone-mont-pudra', 5, null, 'Arabada kullanıyoruz, çok rahat.', '12-18m', 'large', 79, 10.1, 18),
  ('kapitone-mont-pudra', 4, 'Güzel', 'Kapüşonu biraz büyük.', '6-9m', 'true_to_size', 69, 8.0, 27),
  ('kapitone-mont-pudra', 5, 'Beğendik', 'Yumuşak ve kalın.', '9-12m', 'large', 75, 9.2, 33),
  ('salopet-takimi', 5, 'Yıkamaya dayanıklı', 'Çekmedi, rengi solmadı.', '2-3y', 'true_to_size', 94, 14.0, 6),
  ('salopet-takimi', 4, null, 'Gömleği biraz dar kalıp.', '18-24m', 'small', 88, 12.4, 15),
  ('yenidogan-zibin-seti', 5, 'Hastane çantası için ideal', 'İpsiz olması çok iyi.', '0-3m', 'true_to_size', 51, 3.4, 8)
) as r(slug, rating, title, body, size, fit, h, w, ago)
join public.products p on p.slug = r.slug;

insert into public.product_certificates (product_id, kind, title, is_demo)
select id, 'conformity', 'Uygunluk belgesi', true from public.products;
insert into public.product_certificates (product_id, kind, title, is_demo)
select id, 'azo_dye_test', 'Azo boyar madde testi', true from public.products where 'organic' = any (safety_tags);

-- Demo kuponları (spec §5.7). Kodlar ekranda "Demo" notuyla gösterilir.
insert into public.coupons (code, type, value, min_order_kurus, ends_at, per_user_limit, is_active) values
  ('HOSGELDIN10', 'percent', 10, 50000, null, 1, true),
  ('KARGOBEDAVA', 'free_shipping', 0, 0, null, null, true),
  ('BAYRAM100', 'fixed', 10000, 75000, null, null, true),
  ('ESKI20', 'percent', 20, 0, now() - interval '1 day', null, true);
