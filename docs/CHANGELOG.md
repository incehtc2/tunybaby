# Değişiklik Notları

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
