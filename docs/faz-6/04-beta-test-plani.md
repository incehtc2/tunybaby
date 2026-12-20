# Faz 6 · Beta test planı

Spec §13 ve §14: iç test → kapalı beta → yayın. Otomatik testlerin kapsamadığı maddeler burada gerçek
cihazda doğrulanır.

## Aşamalar

1. **İç test (1–2 kişi, 2–3 gün):** EAS preview build (Android APK + iOS TestFlight internal) ve panel
   önizleme adresi. Aşağıdaki listenin tamamı.
2. **Kapalı beta (5–10 ebeveyn, 1 hafta):** Play Internal Testing / TestFlight external. Görev listesi +
   kısa anket. Demo kartlarla sipariş ver, iade talebi aç, değerlendirme yaz.
3. **Yayın kararı:** Kritik hata yok, aşağıdaki kontrol listesi tamamen işaretli.

## Cihaz matrisi

| Cihaz | Neden |
|---|---|
| Küçük telefon (iPhone SE / 360 dp Android) | Kenar boşlukları, buton dizilimi |
| Büyük telefon (iPhone Pro Max) | Düzen |
| Eski Android (API 26–28) | Performans, yazı tipi |

## Kontrol listesi

### Kabul kriterleri (`02-kabul-kriterleri.md` içindeki açık maddeler)
- [ ] Ana sayfa → ürün → sepete ekle 3 dokunuşta.
- [ ] Tüm ekranlar açık ve koyu temada okunur (her ekranın görüntüsü alınır).
- [ ] VoiceOver (iOS) ve TalkBack (Android) ile: ürün bul → beden seç → sepete ekle → ödeme → onay.

### Erişilebilirlik ve ortam
- [ ] En büyük yazı boyutunda (Dynamic Type / Yazı boyutu) metin kesilmiyor, butonlar erişilebilir.
- [ ] Reduce Motion açıkken animasyonlar sadeleşiyor.
- [ ] Yavaş 3G'de iskelet ekranlar görünüyor; çevrimdışı uyarısı ve sepet korunuyor.

### Uçtan uca iş akışı (uygulama + panel)
- [ ] Panelden fiyat ve stok değişikliği uygulamada yeniden açmadan (yenileyince) görünüyor.
- [ ] Panelden kargoya ver → uygulamada bildirim ve takip no.
- [ ] Uygulamada iade talebi → panelde onayla → teslim alındı → ödeme iadesi → uygulamada durumlar.
- [ ] Stok 0 → panelden stok ekle → "stok gelince" bildirimi.
- [ ] Yorum → panelde onay → üründe görünüyor.
- [ ] Hesap silme sonrası aynı e-postayla tekrar kayıt olunabiliyor, eski veriler yok.

### Panel
- [ ] Her rolle (yönetici, editör, depo, müşteri hizmetleri) giriş: yalnızca yetkili menüler görünüyor,
      yetkisiz adres 404.
- [ ] Görsel yükleme (sürükle-bırak), sıralama, silme; uygulamada sıra doğru.
- [ ] CSV dışa aktar → değiştir → içe aktar (hatalı satırlar satır numarasıyla).
- [ ] Denetim kaydında müşteri görüntüleme ve kritik değişiklikler görünüyor.

## Hata bildirimi

Beta katılımcısı: ekran görüntüsü + cihaz + adımlar. Önem: kritik (veri kaybı, ödeme, çökme) / yüksek
(akış tamamlanamıyor) / orta / düşük. Kritik ve yüksekler yayından önce kapanır.
