# Faz 6 · Mağaza metinleri ve gizlilik formları

Ton spec §18'e göre: sade, sıcak, ünlemsiz. **Portfolyo uyarısı:** uygulama demo veriyle çalışır ve gerçek
ödeme almaz; mağaza açıklamasında bu açıkça yazılır (spec §1.2). Gerçek mağaza yayını yapılacaksa demo
cümleleri kaldırılır ve ticaret bilgileri (§13) eklenir.

## Ortak

- **Ad:** Tuny Baby
- **Alt başlık (App Store, 30):** Premium bebek giyimi
- **Kısa açıklama (Google Play, 80):** 0–3 yaş için organik, cilt dostu bebek giyimi. Doğru beden, kolay iade.
- **Kategori:** Alışveriş
- **Yaş sınırı:** 4+ (App Store) / Herkes (Google Play). Uygulama ebeveynlere yöneliktir, çocuklara değil.
- **Anahtar kelimeler (App Store, 100):** bebek,giyim,body,tulum,organik,pamuk,yenidoğan,beden,hediye,çocuk

## Uzun açıklama

Tuny Baby, 0–3 yaş bebek ve çocuk giyimi için sakin ve özenli bir alışveriş deneyimi sunar.

Doğru bedeni bul. Bebeğinin yaşına ve boyuna göre beden önerisi al, beden tablosunu ve diğer ebeveynlerin
"tam oldu / dar geldi" yorumlarını gör.

Cildine uygun olanı seç. Kumaş içeriği, kapanma tipi (çıtçıt, fermuar), bakım talimatı ve güvenlik
etiketleri her üründe açıkça yazar.

Kolayca al, kolayca iade et. Tek sayfada ödeme, siparişini adım adım takip etme ve 14 gün içinde
uygulamadan iade talebi.

Hediye mi? Siparişe hediye paketi ve kısa bir not ekle.

Bu sürüm bir portfolyo uygulamasıdır: ürünler ve siparişler örnek veridir, gerçek ödeme alınmaz.

## Gizlilik: App Store "Privacy Nutrition Labels"

Uygulamada analitik, reklam veya üçüncü taraf izleme SDK'sı yok (2026-12-21). İzleme (tracking): **Hayır**,
dolayısıyla ATT izin penceresi gösterilmez.

| Veri türü | Toplanıyor | Kullanıcıya bağlı | Amaç |
|---|---|---|---|
| E-posta adresi | Evet | Evet | Uygulama işlevi (hesap, sipariş bildirimi) |
| Ad | Evet | Evet | Uygulama işlevi (teslimat) |
| Telefon numarası | Evet | Evet | Uygulama işlevi (kargo) |
| Fiziksel adres | Evet | Evet | Uygulama işlevi (teslimat) |
| Satın alma geçmişi | Evet | Evet | Uygulama işlevi |
| Ödeme bilgisi | Hayır | — | Kart verisi uygulamada işlenmez (sağlayıcı sayfası) |
| Fotoğraflar | Evet (isteğe bağlı) | Evet | İade talebinde hasar fotoğrafı |
| Diğer kullanıcı içeriği | Evet | Evet | Ürün değerlendirmesi |
| Cihaz kimliği (push token) | Evet (izinle) | Evet | Sipariş bildirimleri |
| Sağlık / konum / kişiler | Hayır | — | — |

Çocuk bilgisi (doğum ayı/yılı, isteğe bağlı boy/kilo) ebeveynin hesabında, ayrı rızayla tutulur;
reklam ve profillemede kullanılmaz (spec §9). Apple formunda "Diğer veri" altında "Uygulama işlevi"
olarak belirtilir.

## Google Play "Veri güvenliği" formu

- Veriler aktarım sırasında şifreleniyor mu: **Evet** (HTTPS).
- Kullanıcı verilerin silinmesini isteyebilir mi: **Evet**, uygulama içinden (Hesabım → Hesabı sil) ve
  web üzerinden (silme bağlantısı yayın öncesi eklenecek; Google Play zorunlu kılar).
- Veriler üçüncü taraflarla paylaşılıyor mu: **Hayır** (kargo ve ödeme sağlayıcısına yalnızca siparişi
  tamamlamak için aktarılır; Play bunu "paylaşım" saymaz, "hizmet sağlayıcı" kapsamındadır).
- Toplanan veri türleri yukarıdaki tabloyla aynıdır.
- Hedef kitle: 18 yaş üstü ebeveynler. "Aile" programına başvurulmaz; uygulama çocuklara yönelik değildir.

## Yayın öncesi zorunlu bağlantılar

- [ ] Gizlilik politikası (web adresi) — uygulama içi metin `legal/[doc]` ekranında var, web kopyası gerekli.
- [ ] Hesap silme web sayfası (Google Play).
- [ ] Destek e-postası / web sitesi.
