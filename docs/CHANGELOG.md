# Değişiklik Notları

## Alt bilgi, yardım ve iletişim (2026-12-22)

- Ana sayfanın sonunda mağaza alt bilgisi: güven rozetleri (güvenli ödeme, 14 gün iade, ücretsiz kargo
  eşiği), müşteri hizmetleri (tıklayınca arama / e-posta açılır, çalışma saatleri), yardım bağlantıları
  (SSS, sipariş sorgulama, kargo ve teslimat, iade ve değişim), sözleşmeler (mesafeli satış, ön
  bilgilendirme, KVKK, gizlilik) ve şirket bilgileri (unvan, adres, vergi, MERSİS).
- Yeni **Yardım ve iletişim** ekranı (`/help`): iletişim kanalları, kısayollar ve açılır-kapanır sık
  sorulan sorular. Hesabım'dan da açılır.
- Yeni yasal metinler: kargo ve teslimat, iade ve değişim, gizlilik politikası.
- İletişim ve şirket bilgileri **örnektir** (ekranda "Demo" uyarısıyla); gerçek bilgiler `tr.ts` →
  `store` bölümüne yazılmalı. TODO(spec) §13: ileride panelden (store_settings) düzenlenebilir olmalı.
- Testler: telefon/e-posta bağlantıları ve alt bilgi yönlendirmeleri.

## Panelden banner ve kapak görseli yükleme (2026-12-22)

- Banner (geniş ve mobil) ve koleksiyon kapağı artık panelden yüklenir: sürükle-bırak veya "Görsel seç",
  önizleme, gerekirse adres yapıştırma. Dosyalar Supabase Storage'a (`product-images/banners`,
  `/collections`) gider; WebP/JPEG/PNG, en fazla 5 MB. Ürün görselleriyle aynı kurallar (`lib/upload.ts`).
- Testler: dosya türü/boyut kontrolü ve depo yolu.

## Yeni üst çubuk ve logo (2026-12-22)

- Ana sayfa üst çubuğu: krem zemin, ortada logo, sağda sepet, altında ince altın çizgi (lüks butik düzeni).
  Önceki koyu çubuk mağazanın krem-altın havasına uymadı ve kaldırıldı (`brandBar` token'ları silindi).
- Logo: amblem (hilal + ayıcık) görsel, "TUNY BABY" ve "PREMIUM BABYWEAR" **gerçek metin** (Cormorant
  Garamond / Montserrat). Önceki yatay logo, kabartma efektli fotoğraftan kesilmiş bir görsel olduğu için
  küçük boyutta silik ve bulanıktı. Amblem ve yazılar aynı koyu altın tonda (primaryStrong, kremde 5,7:1).
- Logoya kabartma (emboss) etkisi: amblem ve marka adı üç katman (sol üstte ışık, sağ altta gölge, üstte
  altın). Amblem görselinin opaklığı en koyu çizgide bile %85'te kalıyordu; tam opaklığa ölçeklendi ve
  çizgiler kalınlaştırıldı (gen-brand-assets).
- Alt menüde "Keşfet" yerine ev simgeli "Ana sayfa".
- Varsayılan tema **açık** (önceden telefonun ayarını izliyordu; karanlık moddaki telefonlarda koyu açılıyordu).
  Cihazda kayıtlı tema tercihi bir kez açığa sıfırlanır (tercihler v3); sonra koyu tema Hesabım → Tema'dan
  seçilebilir ve korunur.
- Panel girişi ve yan menüde aynı logo (amblem + metin). Kullanılmayan yatay logo görseli kaldırıldı.

## Tarayıcıda önizleme (2026-12-22)

- Mobil uygulama bilgisayarda tarayıcıda da açılır: Expo sunucusu çalışırken http://localhost:8081.
  `react-native-web` eklendi. Sepet, favoriler, son bakılanlar ve tercihler telefonda `expo-sqlite`, web'de
  `localStorage` ile saklanır (`lib/kv-storage` + `.web.ts`); telefondaki davranış değişmedi.
- React DOM her yerde 19.3.0'a sabitlendi (kökte `pnpm.overrides`): web'de React ile birebir aynı sürüm
  zorunlu; 19.3.1 uygulamayı tarayıcıda açılmaz hâle getiriyordu.
- Masaüstü tarayıcıda uygulama telefon genişliğinde (480 px) ortalanmış sütunda açılır (`lib/layout`).
  Ekran kabı (`Screen`) `flex: 1` ile ekran yüksekliğine sabitlendi; yalnızca `flexGrow` web'de kaydırmayı
  engelliyordu (sayfa donmuş gibi görünüyordu). Kaydırma, masaüstü boyutunda otomatik tarayıcıyla doğrulandı.
- Web'de desteklenmeyenler: push bildirimleri, dokunsal geri bildirim, yerel animasyon sürücüsü (JS ile
  çalışır). Önizleme içindir; gerçek kullanım telefonda.

## Yeni logo ve ana sayfa karşılama alanı (2026-12-21)

- **Logo:** yeni logo (`apps/mobile/assets/brand/logo.webp`, 1024 px). Uygulama ikonu, Android uyarlanabilir
  ikonları, açılış görseli ve favicon bundan yeniden üretildi (`scripts/gen-brand-assets.mjs`).
  Başlıklar için yatay logo (amblem + TUNY BABY) eklendi; rengi temadan gelir, koyu temada da uyumlu.
  Kullanıldığı yerler: ana sayfa üst çubuğu, giriş ekranı, yönetim paneli giriş sayfası ve yan menü.
- **Karşılama alanı:** ana sayfanın en üstünde iki çocuklu fotoğraf (4:3), başlık, kısa metin ve
  "Koleksiyonu keşfet" (Organik seri). Görsel uygulamaya gömülü; veri gelmese de görünür. Metin fotoğrafın
  altında, kontrast her temada güvende. Aynı fotoğraf banner'lardan çıkarıldı (5 → 4 banner).
- **Testler:** karşılama alanı (erişilebilir ad, başlık, yönlendirme) ve logonun ekran okuyucu adı.
- Önceden kurulmuş veritabanları için `supabase/.temp/guncelleme-gorseller.sql` bu değişikliği de içerir
  (eski kurulum + güncelleme = güncel kurulum, testle doğrulandı).

## Alt menüde sepet ve sepete ekleme onayı (2026-12-21)

- **Alt menü:** Keşfet · Kategoriler · Favoriler · **Sepetim** · Hesabım. Sepetim sekmesi ürün adedi
  rozetiyle sepet sayfasını açar. "Ara" sekmesi menüden kalktı; arama ana sayfadaki arama çubuğundan açılır,
  `/search` sayfası korunur. `TODO(spec)`: §4.1 sekme listesi bu karara göre güncellenmeli.
- **Sepete ekleme onayı:** ürün eklenince alttan açılan pencerede fotoğraf, ad, renk/beden, fiyat, sepetteki
  toplam adet ve "Sepete git" / "Alışverişe devam et" seçenekleri. Stok sınırına takılırsa önceki bildirim
  gösterilir.
- **Testler:** alt menü (Sepetim var, Arama yok; sekme sepeti açar) gerçek sekme düzeniyle; onay penceresinin
  iki seçeneği bileşen testiyle.

## Uygulamada gerçek ürün fotoğrafları (2026-12-21)

Karar (proje sahibi): mağazada yalnızca gerçek ürün fotoğrafları görünür; ürün çizimleri kaldırıldı.

- **Demo veri:** ürün görselleri, banner ve koleksiyon kapakları doğrudan `seed.sql` ile gelir. Adresler
  herkese açık GitHub deposundaki işlenmiş görsellerdir; kurulum SQL'i çalıştırıldığında görseller de hazırdır,
  gizli anahtar veya ayrı yükleme gerekmez. Görsel bölümü manifest'ten üretilir (`pnpm images:seed`).
  İstenirse `pnpm images:upload` aynı kayıtları Supabase Storage adresleriyle değiştirir (çift kayıt oluşmaz).
- **Fotoğrafsız 19 ürün taslakta:** mağazada fotoğraflı 15 ürün görünür; panelden fotoğraf eklenip yayına
  alınabilir. "Tükendi" ve "son 2 adet" rozet örnekleri ile demo yorumlar fotoğraflı ürünlere taşındı.
- **Mobil:** ürün çizimleri (`ProductArt`) ve banner çizimleri kaldırıldı. Sepet satırları sepete eklenen
  rengin fotoğrafını, sipariş detayı sipariş anındaki fotoğrafı gösterir. Fotoğraf yoksa sade marka yer
  tutucusu görünür.
- **Sunucu:** `get_order_detail` kalemlerde `image_url` döndürür (`20261223000200_order_detail_image.sql`).
- **Panel:** CSP, GitHub'dan gelen demo görsellerine izin verir.
- **Testler:** yayındaki her üründe fotoğraf var, fotoğrafsız ürün yayında değil; banner/kapaklarda çizim yok;
  seed görsel bölümü manifest ile güncel; sipariş detayı fotoğraf döndürür; ödeme ve katalog testleri
  fotoğraflı ürünlere taşındı.

## Giriş yalnızca ödemede (2026-12-21)

Karar (proje sahibi): uygulama mağaza ana sayfasıyla açılır; ürünler, kategoriler, arama, favoriler ve sepet
girişsiz kullanılır. Giriş veya üye olma yalnızca ödeme adımında zorunludur. Misafir ödeme kaldırıldı.

- **Mobil:** açılıştaki giriş yönlendirmesi ve "misafir olarak devam et" kalktı. Giriş/üye ol ekranı mağazanın
  üstüne açılan, kapatılabilir bir pencere; "Ödemeye geç" giriş ister ve girişten sonra ödeme adımına döner
  (bildirimler ve "stok gelince haber ver" de kendi sayfasına döner). Dönüş adresi yalnızca uygulama içi yol
  olabilir (`safeRedirect`, spec §9). Ödeme ekranındaki misafir e-posta adımı kalktı.
- **Sunucu** (`20261223000100_checkout_login_required.sql`): `place_order` ve `simulate_payment` anonim
  kullanıcıya kapatıldı (PUBLIC dahil); API'den doğrudan misafir sipariş de verilemez. Sepet teklifi girişsiz
  çalışır. Önceden verilmiş misafir siparişleri için sorgulama, takip ve iade açık kalır.
- **Testler:** yönlendirme testi (gerçek düzenlerle: açılışta mağaza, girişte ödemeye dönüş, dış adres
  reddi; eski davranışta kırıldığı doğrulandı), `safeRedirect` testleri; ödeme ve eşzamanlı son adet testleri
  giriş yapmış müşterilerle yeniden yazıldı; güvenlik testindeki anonim fonksiyon listesi 9 → 7.
- `TODO(spec)`: §5.6 "misafir ödeme" metni bu karara göre güncellenmeli.

## Faz 6 — Yayın hazırlığı (2026-12-21)

Belgeler: `docs/faz-6/` (güvenlik raporu, kabul kriterleri kanıtları, mağaza metinleri ve gizlilik formları,
beta test planı, yayın adımları, ekran görüntüsü çekim listesi, mobil ölçümler).

### Güvenlik
- **Şema güvenlik testleri** (`supabase/tests/security.test.ts`, her CI'da): her tabloda RLS; anonim role
  yazma politikası yok; görünümler `security_invoker`; tüm `SECURITY DEFINER` fonksiyonlarda sabit
  `search_path`; anonim kullanıcının çalıştırabildiği yetkili fonksiyonlar yalnızca 9 misafir akışı; panel ve
  iç yardımcılar (bildirim, denetim kaydı, ödeme kesinleştirme) dışarıya kapalı; hassas tablolar anonime okunmaz.
- **`pnpm audit`:** yüksek/kritik yok. 12 orta uyarı mobil test araçlarında (`glob`, `minimatch`) ve SVG
  ayrıştırıcısında (`css-what`); kullanıcı girdisine açık değil (değerlendirme raporda).
- **Panel başlıkları:** Content-Security-Policy, HSTS, Permissions-Policy (production sunucusunda doğrulandı).

### Mobil
- **Paket boyutu (spec §8):** Lucide kök importu tüm kütüphaneyi (5.048 ikon) pakete katıyordu; ikonlar artık
  dosya dosya içe aktarılıyor (`scripts/gen-icons.mjs` → `icons.ts`). Modül 4.233→2.089 (−%51),
  JS 6,27→3,97 MB (−%37), Hermes 8,65→6,10 MB (−%30), paketleme 22→12,5 sn. Kök import ESLint'te yasak.
- **Erişilebilirlik denetimi (spec §16.9):** `scripts/a11y-audit.mjs` tüm Pressable/Touchable/TextInput
  kullanımlarında rol ve etiket arar; `pnpm lint` içinde çalışır. İlk taramada bulunan 2 eksik düzeltildi (33/33).
- **EAS:** `eas.json` preview (iç dağıtım, Android APK, staging) ve production (mağaza, otomatik sürüm) profilleri.
  Proje kimliği, sahip ve paket adı ortamdan okunur (testli). `runtimeVersion: appVersion`.
- **Marka görselleri:** logodan uygulama ikonu, Android uyarlanabilir ikon katmanları, açılış görseli ve favicon
  üretilir (`scripts/gen-brand-assets.mjs`); renkler token'lardan. Expo şablon görselleri ve eski mavi zemin kalktı.

### Demo görselleri
- 27 yapay zekâ üretimi görsel (`data/images/manifest.json`): 21 ürün görseli, 5 ana sayfa banner'ı
  (masaüstü 16:7 + mobil 4:5), 5 koleksiyon kapağı. Ham dosyalar git dışında; işlenmiş WebP'ler 3,1 MB.
- Görsellere göre demo veriye **9 yeni ürün** (fırfır yakalı tulum, hastane çıkışı seti, tembel hayvan
  desenli zıbın seti, örgü kazak ve kadife pantolon, salopet takımı, nakışlı müslin elbise, müslin tulum,
  müslin askılı takım, müslin gömlek ve etek takımı), 2 yeni renk (Kiremit, Karamel) ve 2 koleksiyon
  (Müslin seçkisi, Kampanyalı ürünler). Toplam 34 ürün.
- `pnpm images:process` (deterministik kırpım; logo yarım kalmaz, başlık kesilmez) ve
  `pnpm images:upload` (Storage + kayıtlar; tekrar çalıştırılabilir, `--check` ile yalnızca doğrulama).
- Görsel standardına istisna: üretilmiş görsellerde bebek/çocuk figürü kabul (gerçek fotoğraf yok).
- Test: her görselin ürün/renk/koleksiyonu demo veride var, dosyaları üretilmiş, alternatif metni anlamlı.

### Altyapı
- `apps/admin/next-env.d.ts` git dışına alındı: `next build` dosyayı yeniden yazıp CI biçim adımını kırıyordu.
- Uzak depo: https://github.com/incehtc2/tunybaby

### Test durumu
- tokens 58 · domain 131 · admin 18 · supabase 102 · mobile 45. Biçim, lint (erişilebilirlik denetimi dahil),
  tip kontrolü ve panel derlemesi temiz.

### Açık kalanlar (yayından önce)
- Gerçek cihazda: soğuk açılış ve fps ölçümü; VoiceOver/TalkBack ile ödeme akışı; iki temada ekran kontrolü;
  3 dokunuşta sepete ekleme (`04-beta-test-plani.md`).
- Ekran görüntüleri preview build'den sonra (`06-ekran-goruntuleri.md`).
- Hesap sahibinin adımları: migration'ların Supabase'e uygulanması, Vercel ve EAS kurulumu (`05-yayin.md`).
- Gizlilik politikası ve hesap silme için web sayfaları (mağaza zorunluluğu).
- `expo-dev-client` ve `expo-updates` eklenmedi; panelde nonce tabanlı sıkı CSP yayın sonrası iyileştirme.

## Faz 5 — Yönetim paneli (2026-12-21)

`apps/admin`: Next.js 16 (App Router, Turbopack) + Supabase (`@supabase/ssr`) + Tailwind 4. Mobil uygulamayla
aynı marka token'ları (krem-altın, Cormorant Garamond + Montserrat), açık/koyu tema. Tüm metinler `i18n/tr.ts`.

### Sunucu (Postgres fonksiyonları, `20261222000100_admin.sql`)
Panel personelin kendi oturumuyla çalışır (`service_role` yok). Tek tabloluk düzenlemeler RLS ile, çok
tabloluk işlemler rol kontrollü (`require_staff`) fonksiyonlarla yapılır.
- `admin_dashboard`: ciro, sipariş, ortalama sepet, sepeti terk oranı, başarısız ödeme, günlük seri
  (İstanbul takvimi), en çok satan 5 ürün, yapılacaklar sayaçları.
- Sipariş: `admin_ship_order` (kargo firması + takip no → bildirim), `admin_mark_delivered`,
  `admin_cancel_order` (kargodan önce; stok ve satış sayısı geri, ödeme iade, gerekçe zorunlu).
- İade: `admin_update_return` onayla / reddet (gerekçe zorunlu, müşteriye gider) / teslim alındı (stok geri)
  / ödeme iadesi (tutar iade edilen kalemleri aşamaz; tam iadede sipariş "iade edildi").
- `admin_bulk_set_stock`: SKU ile atomik toplu stok; stok 0'dan yükselince "stok gelince" bildirimi (bir kez).
- `admin_import_catalog`: ürün/renk/varyant CSV upsert, tek işlemde; bilinmeyen kategori/ürün tümünü durdurur.
- Müşteri listesi/detayı ve sipariş detayı: her erişim `audit_logs`'a `pii_read` olarak yazılır;
  çocuk profilleri personele hiç gösterilmez; sipariş erişim anahtarı yanıtta yok.
- `admin_set_staff_role` / `admin_list_staff`: yönetici kendi yönetici rolünü kaldıramaz.
- Denetim kaydı kapsamı: yorum, iade, kargo, kategori, koleksiyon eklendi.
- `store_settings.low_stock_threshold`, `orders.cancel_reason`, `returns.staff_note`.
- Supabase'de herkese açık `product-images` deposu (yalnızca yönetici/editör yazar, 5 MB, webp/jpeg/png).
- Yeni bildirim türleri: `order_cancelled`, `return_rejected`, `back_in_stock`; `order_shipped` takip no taşır.

### Panel ekranları (rol bazlı menü; yetkisiz bölüm 404)
- **Genel bakış:** 7/30/90 gün, KPI kartları, günlük satış grafiği (+ ekran okuyucu için tablo), yapılacaklar.
- **Siparişler:** durum/no ile filtre, sayfalama (listede kişisel veri yok); detayda kalemler, toplamlar,
  kargo hareketleri, adres, kargoya ver / teslim / iptal, iade adımları.
- **İadeler:** işlem bekleyenler ve tümü.
- **Ürünler:** liste ve arama, oluşturma/düzenleme (bakım, güvenlik etiketleri, taslak/yayın), renkler,
  **varyant matrisi** (renk × beden → SKU üretimi, çakışmasız), varyant tablosu (özel fiyat, stok, ölçü),
  **görseller** (sürükle-bırak yükleme, sürükleyerek veya ↑↓ ile sıralama, alternatif metin, renge bağlama),
  **CSV içe aktarma** (önce kontrol, satır numaralı hatalar) ve **dışa aktarma** (aynı şablon, Excel uyumlu).
- **Stok:** düşük stok filtresi, satır içi düzenleme (yalnızca değişenler gönderilir), toplu CSV.
- **Koleksiyonlar, bannerlar (zamanlama, yayın durumu), kuponlar** (limitler, minimum tutar).
- **Yorumlar:** bekleyen/onaylı/reddedilen, fotoğraflar, onayla/reddet.
- **Müşteriler:** rıza durumu, sipariş sayısı ve harcama; detayda rıza geçmişi ve siparişler.
- **Ayarlar:** kargo ücreti, ücretsiz kargo eşiği, iade süresi (en az 14 gün), düşük stok eşiği.
- **Personel** rolleri ve **denetim kaydı** (değişen alanların özeti; tam satır gösterilmez).

### Test durumu
- tokens 58 · domain 131 · supabase 89 · admin 18 · mobile 7 test dosyası. Panel `next build` başarılı.
- Panel testleri, veritabanının fırlattığı her hata kodunun Türkçe karşılığı olduğunu da doğrular.

### Bilinen eksikler
- Panel gerçek Supabase'e karşı uçtan uca denenmedi: migration'lar uzak projeye henüz uygulanmadı.
- E-arşiv fatura entegrasyonu demo. (Banner ve kapak görseli yükleme 2026-12-22'de eklendi.)
- Ayarlarda ödeme yöntemleri, yasal metinler ve bildirim şablonları yok (`TODO(spec)`).
- Sepeti terk oranı yalnızca giriş yapmış kullanıcıların sunucu sepetinden; analitik (§12) gelince değişecek.
- Kategori yönetimi ekranı yok (kategoriler seed/SQL ile).

## Faz 4 — Sipariş sonrası (2026-12-21)

### Sunucu (Postgres fonksiyonları)
- `get_order_detail`: kalemler (iade edilen adet, değerlendirildi mi), kargo zaman çizelgesi, iadeler,
  ödeme özeti (kartın son 4 hanesi), adres snapshot'ı. Sahiplik: kullanıcı veya misafir erişim anahtarı.
- `advance_demo_order`: spec §1.2 "takip adımları örnek verilerle simüle edilir". Ödemeden sonra her
  `store_settings.demo_step_seconds` (varsayılan 2 dk) bir adım: hazırlanıyor → kargoya verildi (takip no)
  → dağıtımda → teslim edildi. İadeler de aynı şekilde ilerler. Zorunlu bildirimler üretilir (spec §10):
  kargoya verildi, teslim edildi, iade onaylandı, iade tamamlandı; değerlendirme çağrısı bir kez.
- `request_return`: teslim edilmiş, 14 gün içinde, açık iade yokken; adet sınırı, hasarlıda fotoğraf zorunlu,
  iade kodu (IADE-XXXXXXXX), iade tutarı. Kısmi/tam iadede sipariş ve ödeme durumu güncellenir.
- `submit_review`: teslim alınmış siparişte ürün varsa "doğrulanmış satın alma"; moderasyona düşer.
- `lookup_guest_order`: misafir için sipariş no + e-posta → erişim anahtarı.
- Supabase'de özel `return-photos` deposu: kullanıcı yalnızca kendi klasörüne yazar/okur.

### Ekranlar
- **Siparişlerim:** liste, durum rozetleri; misafir için **Sipariş sorgula**.
- **Sipariş detayı:** kargo zaman çizelgesi ve takip no (30 sn'de bir canlı yenileme), ürünler,
  adres, ödeme özeti, **e-Arşiv fatura PDF'i** (DEMO işaretli; token renkleri, i18n metinleri), iade uygunluğu
  (süre dolmuşsa buton gizlenir ve neden açıklanır), iade talepleri ve zaman çizelgeleri.
- **İade talebi:** ürün/adet seçimi, neden, hasarda fotoğraf (galeriden, Supabase Storage), not,
  tahmini iade tutarı → iade kodu + QR.
- **Değerlendirme:** puan, kalıp geri bildirimi, isteğe bağlı çocuk boyu/kilosu (spec §1.1).
- **Bildirimler:** okunmamış vurgusu, tümünü okundu yap, siparişe git. İlk siparişten sonra açıklayıcı
  izin ekranı (spec §10), push token kaydı (EAS projectId varsa).
- **Hesabım:** menü (siparişler, adresler, bildirimler + okunmamış sayısı), bildirim tercihleri (sipariş
  bildirimi zorunlu; kampanya izni anında kaydedilir ve rıza geçmişine yazılır).
- **Adreslerim:** liste, ekleme (il seçicili form), varsayılan yapma, silme.
- Yeni UI bileşenleri: `Timeline` (durumu metinle de söyler), `ListRow`.

### Test durumu
- tokens 58 · domain 128 · supabase 88 (Faz 5 admin testleri dahil) · mobile 43. Android paketlemesi başarılı.

### Bilinen eksikler
- Sunucudan push gönderimi (Edge Function + Expo Push API) ve sessiz saat ertelemesi.
- Çocuk profili ekranı ve profile göre beden filtresi; ilçe listesi; hijyen ürünü iade istisnası.
- Değerlendirme çağrısı demoda teslimle birlikte; gerçek akışta teslimden 3–7 gün sonra (`TODO(spec)`).

## Faz 3 — Satın alma (2026-12-20)

### Sunucu (Postgres fonksiyonları, spec §3.2)
İstemci yalnızca `{variant_id, qty}` gönderir; fiyat, stok, kupon ve toplam sunucuda hesaplanır.
- `quote_cart`: güncel fiyat, stok, kupon geçerliliği (nedeniyle) ve toplamlar.
- `place_order`: idempotent (çift tıklama), beklenen toplam tutmazsa `price_changed` ile reddeder
  (spec §17), misafir e-postası, adres doğrulama, taksit kuralı, fiyat/ad/adres snapshot'ı.
  Sipariş "ödeme bekliyor" açılır; stok henüz düşmez.
- `simulate_payment`: DEMO ödeme sağlayıcısı (iyzico hosted sayfasının yerine). Yalnızca test kartları;
  gerçek kart numarası reddedilir. Kart saklanmaz, denemelerde yalnızca son 4 hane tutulur.
- `finalize_paid_order` (iç): stok düşümü tek alt işlemde; bir satır yetmezse hiçbir stok düşmez.
  Satış sayacı, kupon kullanımı, kargo kaydı, sipariş bildirimi.
- `get_order_summary`: onay ekranı ve "uygulama ödeme sırasında kapandı" durum sorgusu (misafir için erişim anahtarıyla).
- Toplam kuralı SQL ve TypeScript'te birebir aynı (testli). Demo kuponlar: HOSGELDIN10, KARGOBEDAVA, BAYRAM100.

### Ekranlar
- **Sepet:** satır bazında fiyat değişikliği / son adet / satışta değil uyarıları, stoğa göre düzelt,
  kupon (geçersizse nedeni), ücretsiz kargo ilerleme çubuğu, çevrimdışı görüntüleme, bekleyen ödeme bandı.
- **Ödeme:** tek sayfa, 5 adımlı akordeon: iletişim (misafir e-posta) → adres (kayıtlı adres / yeni adres,
  81 il seçici) → standart kargo + tahmini teslim aralığı → kart + taksit → özet, hediye notu,
  ön bilgilendirme + mesafeli satış onayı. Buton kilidi + idempotency anahtarı.
- **Demo ödeme sayfası:** test kartları ekranda, dokunarak doldurma, başarısızlık nedenleri, sepet korunur.
- **Onay:** sipariş no, tahmini teslim, ödenen tutar, sade onay animasyonu (Reduce Motion uyumlu).
- PDP'den sepete ekleme (stok sınırlı), rozetli sepet ikonu (ekleme animasyonu).

### Kabul kriterleri (spec §17) — test kanıtı
- Son adet için iki ödeme: yalnızca biri tamamlanır, diğeri `out_of_stock` → `supabase/tests/checkout.test.ts`
- Fiyat farkı gösterilir ve onay alınır → `price_changed` testi + sepet/ödeme ekranı onay diyaloğu
- Başarısız ödemede sepet korunur, aynı siparişle tekrar denenir → ödeme testi

### Test durumu
- tokens 58 · domain 91 · supabase 58 · mobile 35 → **242 test**. Android paketlemesi başarılı.

### Bilinen eksikler
- Gerçek iyzico sandbox entegrasyonu (Edge Function + webhook → `finalize_paid_order`).
- İlçe listesi serbest metin; sunucu sepeti ile cihazlar arası eşitleme; favorilerden toplu sepete ekleme.
- "Siparişi takip et" Faz 4'te (sipariş geçmişi ve kargo takibi).

## Faz 2 — Katalog (2026-12-20)

### Veri ve API
- `product_cards` görünümü (RLS'e tabi): en düşük varyant fiyatı, indirim oranı, renkler ve renk aileleri,
  stoktaki bedenler, toplam stok, puan, kategori soy ağacı (üst kategori alt kategorileri kapsar).
- Türkçe duyarlı, yazım hatasına toleranslı arama (`pg_trgm`): "sapka" = "ŞAPKA", "pjama" → pijama.
  SQL `tr_normalize` ile TypeScript `normalizeTr` aynı kural; eşitlikleri testli.
- Yazarken öneriler (kategoriler üst kategoriyle ayrışır), popüler aramalar, yorum istatistikleri.
- 25 demo ürün, 47 renk, varyantlar, 15 yorum, 3 koleksiyon, 3 banner. Stoklar deterministik:
  "Tükendi" ve "Son 2 adet" örnekleri her kurulumda aynı.
- Tip üreteci görünümleri ve küme döndüren RPC'leri (`SetofOptions`) destekliyor.

### Ekranlar
- **Keşfet:** kampanya carousel'i (kısa otomatik gösterimden sonra durur, duraklat/başlat), hızlı kategoriler,
  yeni gelenler, koleksiyonlar, sana özel (son gezilen + favoriler) / çok satanlar, marka şeridi.
- **Kategoriler → PLP:** filtre alt sayfası (beden, renk, çift uçlu fiyat kaydırıcısı, kumaş/güvenlik,
  kapama, cinsiyet, indirim, stok) ve canlı "Uygula (N ürün)", sıralama, kaldırılabilir filtre çipleri,
  2 sütun / tek sütun, "Daha fazla göster" sayfalama. Filtreler URL'de: derin bağlantı ve geri dönüşte korunur.
- **Arama:** otomatik klavye, öneriler, son aramalar (silinebilir), popüler aramalar, sonuçsuz durumda "Bize yaz".
- **Ürün detayı:** galeri (tam ekran, iOS yakınlaştırma), renk/beden seçimi, stoksuz bedende "Stok gelince haber
  ver", "Bedenini bul" (tablo + boy/kilo öneri aracı), kalıp özeti, düz serim ölçüsü, ip/bağcık uyarısı,
  bakım, Demo belgeler, yorumlar (dağılım, bedene göre filtre, doğrulanmış satın alma), kombini tamamla,
  son gezilenler, paylaş. Beden seçilmeden "Sepete ekle" → beden alanına kaydırma + titreşim.
- **Favoriler:** misafirde cihazda, girişte hesapla birleşir; iyimser güncelleme.
- Ürün görselleri: spec §1.2 gereği gerçek fotoğraf yerine ürün rengine boyanan sade SVG çizimler.

### Test durumu
- tokens 58 · domain 71 · supabase 40 · mobile 28 → **197 test**. Android paketlemesi başarılı.

### Bilinen eksikler
- Sepete ekleme Faz 3'te (şimdilik bildirim gösterir); favorilerden toplu sepete ekleme de Faz 3.
- Çocuk profili ile bedene göre filtreleme: profil ekranı (Faz 4) gelince bağlanacak.
- Android'de galeri yakınlaştırma ve ISO bakım sembol ikonları (`TODO(spec)`).

## Faz 0 + Faz 1 — Hazırlık ve temel altyapı (2026-12-20)

### Faz 0 · Hazırlık
- Marka kimliği: ton, renk rolleri (erişilebilirlik gerekçesiyle), tipografi (Manrope 400/600), görsel üretim standardı.
- Beden tablosu standardı ve öneri kuralları; spec'teki 62–68 cm boşluğu işaretlendi.
- Ürün ve varyant CSV şablonları + Zod doğrulama şeması.
- Ödeme (iyzico sandbox önerisi, `PaymentProvider` arayüzü) ve kargo (simülasyon) kararı.

### Faz 1 · Temel altyapı
- pnpm monorepo, TypeScript strict, ESLint (ham hex yasak kuralı, React Hooks), Prettier, GitHub Actions CI.
- Ortam ayrımı: `EXPO_PUBLIC_APP_ENV` = development | staging | production (`app.config.ts`).
- Tasarım token'ları (açık/koyu) ve 12 temel bileşen: Text, Button, Input, Checkbox, Badge, PriceTag,
  Skeleton, Stepper, SizeChip, StateView, OfflineBanner, Screen.
- Supabase: 31 tablolu şema, tüm tablolarda RLS, kayıt tetikleyicisi, rıza yönetimi, hesap silme, denetim kaydı.
- Kimlik doğrulama: e-posta/şifre giriş ve kayıt (KVKK zorunlu, pazarlama izni ayrı ve kapalı), şifre sıfırlama
  (hesap varlığını açıklamaz), misafir modu, çıkış, hesap silme. Telefon OTP API'si hazır.
- i18n (Türkçe, tip güvenli anahtarlar), çevrimdışı algılama, tema tercihi.

### Test durumu
- tokens 54 · domain 47 · supabase 22 · mobile 20 → **143 test**.

### Bilinen eksikler
- Apple ve Google girişi: istemci kimlikleri gerekli (`TODO(spec)`).
- Telefon OTP ekranı: Supabase'de SMS sağlayıcısı ayarlanınca eklenecek.
- KVKK taslak metin sayfası: Ayarlar > Yasal sayfalar ile birlikte gelecek.
