# Faz 6 · Mağaza ekran görüntüleri ve tanıtım videosu

Ekran görüntüleri gerçek cihazda veya simülatörde, demo veri yüklü (`supabase/seed.sql`) bir ortamda
çekilir. Bu belge çekim listesini, boyutları ve her karede gösterilecek durumu tanımlar.

## Boyutlar

| Mağaza | Cihaz sınıfı | Boyut (dikey) | Adet |
|---|---|---|---|
| App Store | iPhone 6,9" (zorunlu) | 1320 × 2868 | 6–8 |
| App Store | iPhone 6,5" | 1284 × 2778 | 6–8 (6,9" setinden ölçeklenebilir) |
| Google Play | Telefon | 1080 × 1920 veya üstü, 9:16 | 6–8 |
| Google Play | Öne çıkan görsel | 1024 × 500 | 1 |

Kural: Gerçek kişi ve çocuk fotoğrafı yok (spec §1.2). Ürünler sade çizimlerle gösterilir; her karede
küçük "Demo" etiketi görünür.

## Çekim listesi

| # | Ekran | Gösterilecek durum | Başlık önerisi |
|---|---|---|---|
| 1 | Keşfet | Kış koleksiyonu banner'ı, hızlı kategoriler, yeni gelenler | Küçük adımlar, büyük konforlar |
| 2 | Ürün listesi | "Kız bebek", 2 sütun, aktif filtre çipleri (beden + organik) | Bedene ve kumaşa göre süz |
| 3 | Filtre alt sayfası | Beden + fiyat kaydırıcısı, "Uygula (N ürün)" | Aradığını saniyeler içinde bul |
| 4 | Ürün detayı | Organik pamuk body: renk seçili, "Son 2 adet" bedeni, kalıp özeti | Bedenini bul, emin ol |
| 5 | Bedenini bul | Öneri aracı: 65 cm → 6–9 ay sonucu | Boyunu yaz, bedeni önerelim |
| 6 | Sepet | Kupon uygulanmış, ücretsiz kargo ilerleme çubuğu | Kargo bedavaya ne kadar kaldı, gör |
| 7 | Sipariş takibi | Zaman çizelgesi "Dağıtımda" adımında | Siparişini adım adım izle |
| 8 | Koyu tema | Ürün detayı koyu temada | Gece de göz yormaz |

## Hazırlık adımları

1. Supabase'e migration'lar ve `seed.sql` uygulanır; bir demo hesabı açılır.
2. Kare 7 için demo sipariş verilir (test kartı `5528 7900 0000 0008`). Kargo adımları 2 dakikada bir
   ilerlediği için ~5 dakika sonra "Dağıtımda" durumunda çekilir.
3. Cihaz dili Türkçe, saat 09:41, pil dolu, bildirim yok (iOS simülatöründe `xcrun simctl status_bar`).
4. Erişilebilirlik vitrini için ayrıca bir kare: en büyük yazı boyutunda ürün detayı (spec §1.2 portfolyo vurgusu).

## Tanıtım videosu (30–60 sn, spec §1.2)

Akış: Keşfet → ürün detayı → Bedenini bul → sepete ekle (rozet animasyonu) → sepet → ödeme →
demo ödeme sayfası → sipariş onayı → sipariş takibi. Ses yok; altyazılar Türkçe, kısa ve ünlemsiz (spec §18 tonu).

`TODO(spec)`: Görüntüler bu ortamda üretilemedi (cihaz/simülatör yok). Supabase şeması uygulandıktan ve
preview build alındıktan sonra bu listeyle çekilecek.
