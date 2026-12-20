# Faz 6 · Kabul kriterleri (spec §17) ve kanıtları

Durum: ✓ otomatik testle kanıtlı · ◐ kısmen (bileşen testi var, uçtan uca yok) · ☐ elle doğrulanacak

| Kriter | Durum | Kanıt |
|---|---|---|
| Ürün 3 dokunuşta sepete eklenir (ana sayfa → ürün → sepete ekle) | ☐ | Akış tasarımı bunu sağlar; uçtan uca test (Maestro) yok. Beta kontrol listesinde. |
| Stokta olmayan beden seçilemez ama "Stok gelince haber ver" kaydı açılır | ✓ | `apps/mobile/.../ui.test.tsx` "stokta olmayan beden dokunulabilir (haber ver akışı)"; bildirim: `supabase/tests/admin.test.ts` "stok 0 → n olunca stok gelince bildirimi bir kez gider" |
| Sepet fiyatı ödeme anında farklıysa açıkça gösterilir, onay alınır | ✓ | `supabase/tests/checkout.test.ts` "beklenen toplam tutmazsa price_changed ile reddeder"; `apps/mobile/src/features/cart/cart.test.ts` "price_changed…", "fiyat onayı yalnızca verilen satırları günceller" |
| Son adet için iki ödeme: yalnızca biri tamamlanır, diğerine anlaşılır hata | ✓ | `checkout.test.ts` "son adet için iki sipariş…"; `rls.test.ts` "son adet için iki eşzamanlı düşümden yalnızca biri" |
| Ödeme başarısızsa sepet korunur, aynı sepetle tekrar denenir | ✓ | `checkout.test.ts` "başarısız ödemede sipariş tekrar denenebilir"; `cart.test.ts` "başarı ve başarısızlık nedenleri" |
| Uygulama içinden hesap silinir, kişisel veri kaldırılır (yasal saklama hariç) | ✓ | `rls.test.ts` "hesap silme (spec §17)": hesap, profil, favoriler ve rıza kayıtları silinir; sipariş anonimleşerek kalır. Adres ve çocuk profili aynı silmeyle (`on delete cascade`) gider; bu ikisi testte ayrıca sayılmıyor. |
| Koyu ve açık temada tüm ekranlar okunabilir, kontrast kurallarına uyar | ◐ | `packages/tokens` 58 kontrast testi (iki tema); ekran bazlı görsel kontrol beta listesinde |
| Ekran okuyucuyla sepete ekleme ve ödeme tamamlanır | ◐ | Bileşen etiket testleri (ürün kartı, beden çipi, fiyat, zaman çizelgesi, kaydırıcı); VoiceOver/TalkBack ile uçtan uca beta listesinde |
| Fiyat ve stok panelden değişince uygulamaya yeniden yayın olmadan yansır | ✓ | Uygulama fiyat/stoku her istekte sunucudan alır (`product_cards`, `quote_cart`); panel aynı tabloları yazar (`admin.test.ts` toplu stok, CSV içe aktarma) |

Açık kalan üç madde `04-beta-test-plani.md` içinde gerçek cihaz senaryosu olarak yer alıyor.
