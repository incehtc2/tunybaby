# Tuny Baby Mobil E-Ticaret Uygulaması — Proje Spesifikasyonu

> Bu dosya, uygulamanın kapsamını, ekranlarını, tasarım sistemini, veri modelini ve teknik gereksinimlerini tanımlar. Geliştirme sırasında her karar bu dokümana göre verilmelidir. Belirsiz kalan noktalarda varsayım yapmak yerine not düşülmeli ve onay alınmalıdır.

---

## 0. Yer Tutucular (Doldurulacak Bilgiler)

| Anahtar | Değer |
|---|---|
| Marka adı | Tuny Baby |
| Marka slogan | "Küçük adımlar, büyük konforlar" (önerilen) |
| Ürün yaş aralığı | 0–3 yaş (yenidoğan dahil) |
| Hedef kitle | Bebek ve çocuk sahibi ebeveynler (genellikle 25–45 yaş), hediye alan yakınlar (anneanne, dede, akraba) |
| Marka tonu | `{{TON: örn. minimal, premium, samimi, genç}}` |
| Ana renk | `{{ANA_RENK_HEX}}` |
| Logo dosyası | `{{LOGO_YOLU}}` |
| Platformlar | iOS, Android |
| Dil | Türkçe (ana), İngilizce (ikincil, sonraki sürüm) |
| Para birimi | TRY |
| Kargo firmaları | `{{KARGO_FIRMALARI}}` |
| Ödeme sağlayıcısı | `{{ODEME_SAGLAYICI: örn. iyzico, PayTR}}` |

---

## 1. Ürün Vizyonu

Uygulama, markanın fiziksel ve dijital kimliğini birleştiren, hızlı ve keyifli bir alışveriş deneyimi sunan bir mobil mağazadır. Kullanıcı, ürünü keşfetmekten satın almaya ve siparişini takip etmeye kadar her adımda sürtünmesiz ilerlemeli; marka estetiği her ekranda hissedilmelidir.

### Temel ilkeler
1. **Hız:** Ürün görselleri ve listeler anında yüklenmeli. Hedef: uygulama açılışından ana sayfanın görünmesine kadar 2 saniyeden kısa süre (orta segment cihazda).
2. **Netlik:** Beden, renk, stok, fiyat ve kargo bilgisi hiçbir zaman belirsiz olmamalı.
3. **Güven:** Ödeme, iade ve gizlilik akışları şeffaf ve öngörülebilir olmalı.
4. **Estetik:** Ürün fotoğrafları kahraman konumundadır; arayüz onların önüne geçmemeli.
5. **Erişilebilirlik:** WCAG 2.1 AA seviyesi hedeflenir.

---

## 1.1 Tuny Baby'ye Özgü Gereksinimler

Bu marka bebek ve çocuk giyimi satar. Genel giyim uygulamasından farklı olarak aşağıdaki kurallar geçerlidir ve tüm ekranlara yansımalıdır.

### Ebeveyn odaklı deneyim
- **Çocuk profilleri:** Ebeveyn hesabına birden fazla çocuk eklenebilir (ad, doğum ayı/yılı, cinsiyet isteğe bağlı). Profil seçildiğinde ürün listesi o çocuğun bedenine göre filtrelenir.
- **Çocuk verisi minimizasyonu:** Yalnızca doğum ayı/yılı tutulur. Çocuğun tam doğum tarihi, fotoğrafı veya soyadı toplanmaz. Ad alanı isteğe bağlıdır ve yalnızca ebeveynin göreceği şekilde kullanılır.
- **Yaşa göre beden önerisi:** Beden tablosu yaş, boy ve kilo ile gösterilir. Kullanıcı çocuğunun boyunu girerse uygun beden önerilir. Öneri kesin değil, yönlendirici olarak sunulur.
- **Hediye modu:** Hediye alan kişi için yaş ve beden önerisi, hediye paketi seçeneği, hediye notu ve alıcıya doğrudan gönderim.
- **Doğum listesi (sonraki sürüm):** Yeni bebeği olan ebeveyn bir liste oluşturur, misafirler paylaşılan link ile listeden ürün seçer.

### Ürün ve beden yapısı
- **Yaş bazlı kategoriler ve beden tablosu:**

| Beden etiketi | Boy (cm) | Kilo (kg) |
|---|---|---|
| 0–3 ay | 50–56 | 3–5 |
| 3–6 ay | 56–62 | 5–7 |
| 6–9 ay | 68–74 | 7–9 |
| 9–12 ay | 74–80 | 9–10,5 |
| 12–18 ay | 80–86 | 10–12 |
| 18–24 ay | 86–92 | 12–13,5 |
| 2–3 yaş | 92–98 | 13–15 |

- **Kategori ağacı:** Yenidoğan (0–3 ay), Kız bebek, Erkek bebek, Unisex bebek (her biri için body, tulum, sweatshirt, pantolon, elbise, mont, pijama), Kız çocuk ve Erkek çocuk (1–3 yaş; T-shirt, pantolon, elbise, mont, pijama), Aksesuar (şapka, çorap, bandana, battaniye), Hediye setleri (yenidoğan seti, kışlık set, bayram seti).
- **Not:** Beden değerleri yaygın Türkiye ölçülerine dayanır; markanın kendi kalıp tablosuyla doğrulanmalıdır.
- **Beden alanları:** Yaş etiketi, boy aralığı (cm) ve kilo aralığı (kg). Örnek: `size_label: "6–9 ay", height_cm: "66–72", weight_kg: "6–9"`.
- **Üründe ek alanlar:** `kumas_kompozisyonu` (örn. %100 organik pamuk), `dikis_tipi` (düğmesiz, çıtçıtlı, fermuarlı, sırt kapamalı), `kapama_tipi`, `ip_ve_bant_var_mi` (boyun ve bel bölgesindeki ip/bağcık bilgisi), `yikama_sicakligi`, `kullanim_uyarisi`.
- **Güvenlik etiketleri:** Ürün kartında ve detayda "Cilt dostu", "Organik", "Düğmesiz" gibi filtrelenebilir özellikler.
- **Renk ve desen:** Bebek ürünlerinde renk adı ve açık tonlar öne çıkar. Desen ile renk varyantları ayrı yönetilebilir.

### Güvenlik ve uygunluk
- Ürün detayında kumaş testi bilgileri (boya, formaldehit, azo boya) ve uygunluk belgesi (TSE veya ilgili standart) için yer olmalı. Belgeler yüklü değilse alan gizlenir, sahte bilgi gösterilmez.
- Ip ve çekme güvenliği uyarısı: Boyunluk, bağcık veya çekme ipi olan ürünlerde kullanıcıya uyarı gösterilir.
- Bebek bakım talimatları için sembol seti (yıkama, kurutma, ütü) ikonlu gösterilir.
- Ürün güvenliği ile ilgili şikâyet formu uygulamada ve yardım bölümünde bulunur.
- Standartlar ve test bilgileri marka ile birlikte doğrulanmalıdır. Bu dokümandaki standart adları örnek niteliğindedir.

### Müşteri deneyimi
- Ürün fotoğraflarında çocuk modeller kullanılır. Ürün ölçüsü (düz serim ölçüsü) ayrıca gösterilir, çünkü model fotoğrafı tek başına beden bilgisi vermez.
- Yorumlarda "Çocuğum X boyunda ve Y kilo, bu beden uydu mu?" bilgisi öne çıkar. Yorum formu bu alanları ister.
- Büyüyen çocuklar için "Bir sonraki beden" önerisi ve kullanılmış ürün iade/değişim kolaylığı (sonraki sürüm).
- Mevsimsel koleksiyonlar: Yenidoğan, 1–3 yaş, kış, yaz, bayram ve özel gün kampanyaları.
- Doğum günü, bebek hediyesi ve bayram kampanyaları için bildirim tercihleri ebeveyne sorulur.

---

## 1.2 Proje Türü: Portfolyo

Bu proje gerçek bir satış uygulaması değil, bir portfolyo çalışmasıdır. Amaç, UI/UX, frontend, mobil ve backend yetkinliğini işverenlere ve müşterilere göstermektir. Bu nedenle öncelik gerçek operasyon değil, **görsel kalite, akıcı akışlar, kod düzeni ve anlatılabilir bir hikâye** olmalıdır.

### Ne değişiyor
- **Veri:** Tüm ürünler, fiyatlar, yorumlar ve siparişler örnek veridir. Her yerde "Demo" etiketi veya kenar notu bulunur.
- **Görseller:** Gerçek kişilerin ve çocukların fotoğrafı kullanılmaz. Stok fotoğraf, yapay zekâ üretimi veya sade ürün çizimleri tercih edilir.
- **Ödeme:** Gerçek para işlemi yok. iyzico veya PayTR sandbox ortamı ya da simüle edilmiş bir ödeme akışı kullanılır. Test kartı numaraları ekranda gösterilir.
- **Kargo ve takip:** Gerçek kargo entegrasyonu yok. Takip adımları örnek verilerle simüle edilir.
- **Yasal metinler:** Gerçek hukuki belge gerekmez. KVKK aydınlatma metni ve mesafeli satış sözleşmesi taslak metin olarak yer alır, bu da yapıyı göstermek için yeterlidir. Hesap silme akışı ise tam olarak çalışır.
- **Uygunluk belgeleri:** Yayın ön koşulu kaldırılır. Ürün detayında belge alanı yapı olarak gösterilir, değerler "Demo" olarak işaretlenir.
- **Yayın ve hesaplar:** Web yönetim paneli ve tanıtım sayfası Vercel'de (kullanıcının hesabı), kaynak kod GitHub'da (kullanıcının hesabı), mobil uygulama Expo hesabı (kullanıcının hesabı) üzerinden Expo Go veya EAS preview build ile yayınlanır. Supabase kurulumu örnek verilerle çalışır.

### Portfolyoda öne çıkacak kısımlar
1. **Ana ekran, ürün detayı ve sepet:** Animasyonlar, skeleton yüklemeler, beden seçimi ve kargo ilerleme çubuğu
2. **Karanlık tema ve erişilebilirlik:** Dynamic Type ve ekran okuyucu desteği, bu bir fark yaratır
3. **Yönetim paneli:** Ürün, stok ve sipariş yönetimi, grafiklerle dashboard
4. **Performans:** Görsel optimizasyonu ve liste performansı için ölçülebilir sonuçlar
5. **Anlatım:** Her ekran için kısa bir "neden bu karar" notu içeren case study sayfası

### Teslim paketi
- Canlı demo bağlantısı (mobil preview ve web yönetim paneli)
- README: kurulum, teknoloji yığını, mimari kararlar
- Ekran görüntüleri ve kısa tanıtım videosu (30–60 saniye)
- Case study sayfası: problem, kullanıcı akışları, tasarım kararları, teknik zorluklar, sonuçlar
- Kodun GitHub'da açık ve düzenli olması

---

## 2. Kapsam

### 2.1 MVP (Sürüm 1.0) — Zorunlu
- Kimlik doğrulama (e-posta/şifre, telefon OTP, Apple ile giriş, Google ile giriş)
- Misafir olarak gezinme ve misafir ödeme
- Ana sayfa (kampanya, yeni gelenler, koleksiyonlar)
- Kategori ve alt kategori gezintisi
- Arama, öneriler ve son aramalar
- Filtreleme ve sıralama
- Ürün detay sayfası (galeri, varyant seçimi, beden tablosu, yorumlar)
- Favoriler
- Sepet (varyant bazlı)
- Ödeme akışı (kart, taksit, Apple Pay, Google Pay, kapıda ödeme veya havale seçeneği yapılandırılabilir)
- Sipariş onayı, sipariş geçmişi ve kargo takibi
- İade/değişim talebi
- Profil, adres yönetimi, ayarlar
- Push bildirimleri (sipariş durumu)
- KVKK aydınlatma metni, açık rıza, hesap silme
- Yönetim paneli (ürün, stok, sipariş, banner, kupon)

### 2.2 Sonraki Sürümler
- Sadakat puanı ve üyelik seviyeleri
- Doğum günü ve kişisel kampanyalar
- "Stok gelince haber ver"
- Stil önerisi / kombin önerisi
- Mağaza bulucu (harita ile fiziksel mağazalar)
- Canlı destek (chat)
- Çoklu dil

---

## 3. Teknik Mimari

### 3.1 Önerilen Yığın
| Katman | Teknoloji | Gerekçe |
|---|---|---|
| Mobil | React Native + Expo (SDK güncel), TypeScript | Tek kod tabanı, iOS ve Android |
| Navigasyon | Expo Router | Dosya tabanlı, deep link desteği |
| Durum yönetimi | Zustand (istemci durumu) | Hafif ve basit |
| Sunucu verisi | TanStack Query | Önbellek, yeniden deneme, arka plan yenileme |
| Form | React Hook Form + Zod | Doğrulama şeması tek yerde |
| Backend | Supabase (PostgreSQL, Auth, Storage, Edge Functions, Realtime) | Auth ve veritabanı hazır |
| Ödeme | iyzico veya PayTR (sunucu tarafında Edge Function ile) | Türkiye'de yaygın, PCI DSS uyumlu |
| Push | Expo Notifications + FCM/APNs | Tek API |
| Analitik | Firebase Analytics veya Amplitude | Huni ve davranış takibi |
| Hata izleme | Sentry | Çökme ve performans |
| Yönetim paneli | Next.js (App Router) + Supabase, Vercel üzerinde | Mevcut Vercel/Supabase deneyimi ile uyumlu |
| Görsel CDN | Supabase Storage + görsel dönüştürme (WebP/AVIF, boyutlandırma) | Hız ve maliyet |

### 3.2 Mimari İlkeler
- Ödeme, sipariş oluşturma ve stok düşme işlemleri **yalnızca sunucu tarafında** (Edge Function veya veritabanı işlemleri) yapılır. İstemci fiyat veya stok kararı vermez.
- Fiyatlar her zaman sunucudan okunur; sepette saklanan fiyat yalnızca gösterim içindir ve ödeme anında yeniden hesaplanır.
- Stok düşümü ödeme onayından sonra atomik işlemle yapılır (aşırı satışı önlemek için).
- Tüm API çağrıları tip güvenlidir (Supabase tip üretimi: `supabase gen types`).
- Özellik klasörü yapısı: `features/auth`, `features/catalog`, `features/cart`, `features/checkout`, `features/orders`, `features/profile`.
- Ortam değişkenleri: `development`, `staging`, `production` ayrımı zorunlu.

### 3.3 Veri Modeli (Özet)

```
users            (id, email, phone, full_name, birth_date, kvkk_consent_at, marketing_consent_at, created_at)
addresses        (id, user_id, title, full_name, phone, city, district, address_line, is_default)
categories       (id, parent_id, slug, name_tr, sort_order, is_active)
products         (id, slug, name, description, category_id, brand, fabric_composition, care_instructions,
                  fit_type, price, compare_at_price, currency, is_active, created_at)
product_variants (id, product_id, sku, color_name, color_hex, size, price_override, stock_qty, is_active)
product_images   (id, product_id, color_id?, url, alt_text, sort_order)
size_guides      (id, category_id, measurements_json)
reviews          (id, product_id, user_id, rating, title, body, fit_feedback, height_cm, weight_kg, usual_size, is_verified_purchase, status, created_at)
review_photos    (id, review_id, url)
favorites        (user_id, product_id, created_at)
stock_alerts     (user_id, variant_id, notified_at)
carts            (id, user_id | null, session_id | null, updated_at)
cart_items       (id, cart_id, variant_id, quantity)
coupons          (id, code, type, value, min_order_amount, starts_at, ends_at, usage_limit, per_user_limit, is_active)
orders           (id, order_no, user_id | null, guest_email, status, subtotal, discount_total, shipping_total, grand_total,
                  payment_status, payment_provider_ref, shipping_address_snapshot, created_at)
order_items      (id, order_id, variant_id, product_name_snapshot, sku, size, color, unit_price, quantity)
shipments        (id, order_id, carrier, tracking_no, status, shipped_at, delivered_at)
returns          (id, order_id, status, reason, requested_at, return_tracking_no, refund_amount)
banners          (id, placement, image_url, title, link_type, link_target, starts_at, ends_at, sort_order, is_active)
notifications    (id, user_id, type, title, body, payload, read_at, created_at)
audit_logs       (id, actor_id, action, entity, entity_id, diff, created_at)
```

**Kurallar:**
- Sipariş ve sipariş kalemleri oluşturulduğu andaki fiyat, ürün adı ve adres bilgisini **anlık görüntü (snapshot)** olarak saklar. Ürün sonradan değişse bile geçmiş siparişler değişmez.
- Silme yerine pasifleştirme (`is_active`, `deleted_at`) tercih edilir.
- Row Level Security (RLS) tüm kullanıcı tablolarında aktiftir. Kullanıcılar yalnızca kendi verilerini okuyabilir.

---

## 4. Bilgi Mimarisi ve Gezinme

### 4.1 Alt Sekme Çubuğu (Tab Bar), 5 sekme
1. **Keşfet** (ana sayfa)
2. **Kategoriler**
3. **Arama** (ikon, tıklanınca arama ekranı açılır)
4. **Favoriler**
5. **Hesabım** (sepet, sipariş ve profil burada; sepet ikonu üst sağda rozet ile gösterilir)

Sepet, her zaman üst sağda ikon ve adet rozeti ile görünür. Sepete ekleme animasyonu rozetin kısa süre büyümesiyle geri bildirim verir.

### 4.2 Ekran Haritası
```
Splash / Onboarding (ilk açılış)
└── Giriş / Kayıt / Misafir
    └── Ana Tab
        ├── Keşfet
        │   ├── Kampanya detayı
        │   ├── Koleksiyon sayfası
        │   └── Ürün detay ──► Beden tablosu (sheet), Yorumlar, Görsel galeri
        ├── Kategoriler
        │   ├── Kategori listesi (alt kategoriler)
        │   └── Ürün listesi ──► Filtre (sheet), Sıralama (sheet)
        ├── Arama
        │   ├── Arama önerileri / son aramalar
        │   └── Sonuçlar ──► Filtre, Sıralama
        ├── Favoriler
        └── Hesabım
            ├── Sepet ──► Ödeme ──► Sipariş onayı
            ├── Siparişlerim ──► Sipariş detay ──► Kargo takibi, İade talebi
            ├── Adreslerim
            ├── Bildirimler
            ├── Ayarlar (dil, bildirim tercihleri, KVKK, hesap silme)
            └── Yardım (SSS, iletişim, iade koşulları)
```

---

## 5. Ekran Gereksinimleri

Her ekran için: boş durum (empty state), yükleniyor (skeleton), hata durumu ve çevrimdışı davranış tasarlanmalıdır.

### 5.1 Açılış ve Kimlik Doğrulama
- **Onboarding:** 3 kısa ekran, markayı anlatan görsel, "Atla" seçeneği. Yalnızca ilk açılışta gösterilir.
- **Giriş:** Üstte Apple ve Google butonları, altta e-posta/şifre. "Misafir olarak devam et" seçeneği belirgin ama ikincil olmalı.
- **Kayıt:** Ad, e-posta, şifre (güç göstergesi), KVKK onayı (zorunlu), ticari elektronik ileti onayı (isteğe bağlı, ayrı kutu).
- **Telefon ile giriş:** 6 haneli OTP, otomatik doldurma (iOS ve Android).
- **Şifremi unuttum:** E-postaya bağlantı; hesabın varlığı açıklanmaz (güvenlik).

### 5.2 Ana Sayfa (Keşfet)
Sıralama:
1. Üst bar: logo, arama alanı (tıklanınca arama ekranına), sepet ikonu
2. Ana kampanya banner'ı (otomatik kayan, kullanıcı kaydırabilir, duraklatılabilir)
3. Hızlı kategori ikonları (yatay kaydırma)
4. "Yeni gelenler" yatay ürün listesi
5. Sezon koleksiyonları (büyük kartlar, kapak görseli + başlık)
6. "Sana özel" (son gezilen ve favorilere göre; giriş yapılmamışsa "Çok satanlar")
7. Marka hikâyesi veya sosyal kanıt (kısa şerit)

**Kurallar:** Banner görselleri WebP, mobil için ayrı kırpılmış sürüm. Kayan banner kısa süreli ilk gösterimden sonra otomatik durmalı; kullanıcı dokunursa kaydırma kontrolü ön planda olmalı.

### 5.3 Kategori ve Ürün Listesi (PLP)
- İki sütunlu ızgara (varsayılan). Kullanıcı tercihle tek sütunlu büyük görünüme geçebilmeli.
- Her ürün kartı: ana görsel (3:4 oran), marka (opsiyonel), ürün adı (en fazla iki satır), fiyat, indirimli ise eski fiyat üstü çizili, renk noktaları (en fazla 4, sonrası "+2"), favori kalp ikonu.
- **Rozetler:** "Yeni", "İndirim %X", "Son N adet" (stok 3 veya daha azsa), "Tükeniyor" (ürün tamamen tükendiyse gri kart).
- Sonsuz kaydırma yerine sayfalama + "daha fazla" hissi; kaydırma pozisyonu geri dönüşte korunmalı.
- **Filtre** (alt sayfa / sheet): yaş grubu (öncelikli), çocuk profiline göre uygun beden, kumaş ve kapama tipi (düğmesiz, fermuarlı vb.), renk, fiyat aralığı (çift uçlu kaydırıcı), marka, kumaş, indirimli ürünler, stokta olanlar. Seçilen filtreler üstte yatay çip olarak görünür ve tek dokunuşla kaldırılabilir. Sonuç sayısı butonda canlı güncellenir ("Uygula (48 ürün)").
- **Sıralama:** En yeniler, fiyat artan/azalan, en çok satanlar, en yüksek puanlılar, indirim oranı.

### 5.4 Arama
- Açılınca klavye otomatik açılır.
- Yazarken öneriler (ürün adı, kategori, marka). Yazım hatası toleransı (fuzzy search).
- Boş durumda: son aramalar (silinebilir) ve popüler aramalar.
- Sonuç yoksa: benzer öneriler ve "Aradığını bulamadın mı? Bize yaz" yönlendirmesi.

### 5.5 Ürün Detay Sayfası (PDP) — En Kritik Ekran
Sıralama:
1. **Görsel galeri:** Tam genişlik, yatay kaydırmalı, sayfa göstergesi (nokta). Dokunarak tam ekran ve pinch-to-zoom. Renk değişince galeri o renge ait fotoğraflara geçer. Mümkünse kısa ürün videosu (sessiz, otomatik oynatma, ilk kare önizleme).
2. **Başlık ve fiyat:** Marka, ürün adı, fiyat (indirim varsa eski fiyat ve indirim oranı), "Taksit seçenekleri" bağlantısı.
3. **Renk seçimi:** Renk noktaları + adı. Seçili renk belirgin çerçeveli.
4. **Beden seçimi:**
   - Tüm bedenler görünür; stokta olmayanlar üstü çizili ve soluk, dokunulabilir ama "Stok gelince haber ver" tetikler.
   - "Bedenini bul" bağlantısı: beden tablosu alt sayfası ve kısa bir boy/kilo öneri aracı.
   - Kalıp bilgisi: "Dar kalıp", "Normal kalıp", "Bol kalıp" etiketi, kullanıcı yorumlarına dayalı ("Müşterilerin %70'i normal bedenini seçiyor" gibi, yeterli yorum varsa).
5. **Sepete ekle** (sabit alt bar): Beden seçilmeden buton pasif ama tıklanınca beden alanına kaydırma ve titreşim geri bildirimi. Seçimden sonra ana CTA aktif. Yanında favori butonu.
6. **Ürün açıklaması:** Kısa açıklama, uzun açıklama (genişlet). Kumaş bileşimi, bakım talimatları (ikonlu), menşei, model bilgisi (model boyu, yaşı ve giydiği beden, örn. "Model 92 cm, 2–3 yaş, 2–3 yaş bedeni giyiyor") ve düz serim ölçüsü (göğüs, boy, kol uzunluğu).
7. **Kargo ve iade bilgisi:** Kısa şerit ("Ücretsiz kargo: 1000 TL üzeri", "14 gün içinde ücretsiz iade").
8. **Yorumlar:** Ortalama puan ve dağılım çubukları, fotoğraflı yorumlar öne çıkar, "Doğrulanmış satın alma" rozeti, beden/boy filtresi ("Benimle aynı boy ve kilodaki kişiler").
9. **Tamamlayıcı ürünler:** "Kombini tamamla" yatay listesi.
10. **Son gezilenler** (en altta).

**Paylaş** ikonu üst barda: derin bağlantı ile ürün sayfasına yönlendirir.

### 5.6 Favoriler
- Grid görünüm, ürün kartı aynı.
- Ürün stokta yoksa kartta "Stok gelince haber ver" durumu.
- Çoklu seçim ile toplu sepete ekleme (yalnızca stoktaki varyantlar).
- Misafir favorileri cihazda saklanır; giriş yapınca hesapla birleştirilir (çakışma olursa tek liste).

### 5.7 Sepet
- Ürün kartı: görsel küçük, ürün adı, renk ve beden, birim fiyat, adet kontrolü (+/-), sil.
- Stok değiştiyse uyarı ("Bu üründen yalnızca 2 adet kaldı"). Fiyat değiştiyse uyarı ve yeni fiyat.
- Kupon kodu alanı, uygulanınca indirim satırı görünür; geçersizse neden açıklanır.
- **Alt özet:** ara toplam, indirim, kargo (eşik bilgisi: "1000 TL'ye X TL kaldı, kargo ücretsiz"), toplam. Kargo eşiği bir ilerleme çubuğuyla gösterilir.
- Sepet boşsa: markaya özel boş durum, "Yeni gelenlere göz at" butonu ve son gezilen ürünler.
- Sepet çevrimdışıyken de görüntülenebilir; ödemede bağlantı gereklidir.

### 5.8 Ödeme (Checkout)
Tek sayfa tercih edilir, adımlar kaydırmalı bölümlerle (accordion) gösterilir:
1. **Kimlik:** Misafir ise e-posta (sipariş bildirimi için) veya giriş yap seçeneği.
2. **Teslimat adresi:** Kayıtlı adres seçimi veya yeni adres. Adres formu il/ilçe seçici içerir. Telefon zorunlu (kurye için).
3. **Teslimat yöntemi:** Standart kargo (tahmini tarih aralığı), hızlı kargo (varsa), mağazadan teslim (varsa).
4. **Ödeme yöntemi (ilk sürüm):** Kredi kartı ve taksit seçimi. Apple Pay / Google Pay, havale/EFT ve kapıda ödeme sonraki sürümlerde eklenecek şekilde mimari bu yöntemleri destekleyecek biçimde tasarlanır.
5. **Özet ve onay:** Ürünler, toplam, KVKK ve mesafeli satış sözleşmesi onayı (zorunlu, bağlantılı metin), "Siparişi tamamla".

**Ödeme kuralları:**
- Kart bilgisi uygulamada **saklanmaz**. Ödeme sağlayıcının güvenli sayfası veya SDK'sı kullanılır.
- Ödeme sırasında uygulama kapanırsa sipariş "ödeme bekliyor" durumunda kalır; kullanıcı geri döndüğünde durum sorgulanır.
- Çift tıklamaya karşı buton kilitlenir ve işlem anahtarı (idempotency key) kullanılır.
- Başarısız ödemede neden açıklanır ("Kart limiti yetersiz", "3D doğrulama tamamlanmadı") ve tekrar deneme yolu açık tutulur. Sepet korunur.
- Ödeme başarılıysa **sipariş onay ekranı**: sipariş numarası, tahmini teslim tarihi, "Siparişi takip et" ve "Alışverişe devam et" butonları, konfeti yerine sade ve marka tonuna uygun bir onay animasyonu.

### 5.9 Siparişlerim ve Takip
- Liste: sipariş no, tarih, durum rozeti (Hazırlanıyor, Kargoda, Teslim edildi, İade süreci), ürün küçük görselleri.
- Detay: ürünler, adres, ödeme özeti, fatura görüntüleme (e-arşiv PDF), kargo takip adımları (zaman çizelgesi), kargo firmasına doğrudan bağlantı.
- Durum değişikliğinde push bildirimi.
- Teslim sonrası: "Ürünü değerlendir" çağrısı (sipariş sonrası 3–7 gün içinde, bir kez gönderilir).

### 5.10 İade ve Değişim
- **Varsayılan koşul:** 14 gün içinde cayma hakkı, iade kargosu ücretsiz, hasarlı veya yanlış üründe ücretsiz, hijyen gerektiren ürünler hariç. Ayrıntılar bölüm 18'de.
- Sipariş detayından "İade/Değişim talebi" → ürün seçimi → neden (beden uymadı, beğenmedim, hasarlı, yanlış ürün) → fotoğraf (hasar ise zorunlu) → onay.
- İade kodu ve kargo etiketi (QR veya PDF) uygulamada gösterilir.
- Talep durumu zaman çizelgesi ile izlenir; iade ücreti ödeme yöntemine göre açıklanır.
- İade süresi dolmuşsa talep butonu gizlenir ve neden açıklanır.

### 5.11 Profil ve Ayarlar
- Kişisel bilgiler, şifre değiştirme, adres yönetimi (varsayılan adres).
- Bildirim tercihleri: sipariş (zorunlu, kapatılamaz), kampanya (isteğe bağlı). Tercihler anlık kaydedilir.
- Dil ve görünüm: sistem, açık, koyu tema.
- KVKK: aydınlatma metni, açık rıza yönetimi, veri indirme talebi, **hesap silme** (doğrudan erişilebilir, onay adımlı, geri alınamaz uyarısı).
- Yasal sayfalar: mesafeli satış sözleşmesi, gizlilik politikası, iade koşulları, çerez/izin metinleri.
- Uygulama sürümü ve destek bağlantıları.

### 5.12 Yardım
- SSS (kategorili, arama destekli), iade ve kargo bilgisi, beden rehberi, iletişim (form, e-posta, WhatsApp bağlantısı, çalışma saatleri).

---

## 6. Tasarım Sistemi

### 6.1 Tasarım İlkeleri
- **Ürün öncelikli:** Arayüz renkleri nötr tutulur; ürün fotoğrafları renk kazandırır.
- **Bol boşluk:** Moda markaları nefes alan düzen ister. Sıkışık ızgaralardan kaçınılır.
- **Tutarlı hareket:** Geçişler kısa (200–300 ms), yumuşak eğrili (ease-out). Gereksiz animasyon yok.
- **Mikro etkileşim:** Favori, sepete ekleme, adet değişimi gibi anlarda dokunsal (haptic) ve görsel geri bildirim.

### 6.2 Renk Sistemi (Token'lar)
Renkler doğrudan bileşenlerde değil, token olarak tanımlanır.

```
Marka:           primary (ana marka rengi), primary-hover, primary-subtle
Nötr (kağıt):    background, surface, surface-raised, border, border-strong
Metin:           text-primary, text-secondary, text-tertiary, text-inverse
Durum:           success, warning, error, info (her biri için metin ve arka plan)
Fiyat:           price (normal), price-sale (indirim), price-old (eski fiyat, üstü çizili)
Stok:            stock-ok, stock-low (son adetler), stock-out (tükendi)
```

- Açık ve koyu tema için iki set tanımlanır. Koyu temada ürün fotoğrafları için arka plan yumuşatması yapılır.
- **Kontrast:** Metin ve arka plan kombinasyonları en az 4.5:1 (normal metin) ve 3:1 (büyük metin/ikon) olmalıdır.
- Renk tek başına bilgi taşımaz: stok durumu metinle de belirtilir.

### 6.3 Tipografi
- **Başlık fontu:** Markanın karakterini taşıyan, zarif ya da modern bir sans-serif veya serif (`{{BASLIK_FONTU}}`).
- **Gövde fontu:** Okunabilirliği yüksek sans-serif (örn. Inter, Manrope veya marka fontu). Türkçe karakter desteği (ş, ğ, ı, İ, ö, ü, ç) zorunlu.
- **Ölçek:** 12, 14, 16, 18, 22, 28, 34 px. Gövde metni en az 16 px.
- **Kalın/ince:** Yalnızca iki ağırlık (regular 400, medium 500–600). Fiyatlar tabular rakamlarla (eşit genişlikli) gösterilir.
- Büyük harf kullanımı kısa etiketlerle sınırlı (örn. beden, rozet).

### 6.4 Boşluk ve Ölçü
- 4 px tabanlı grid: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.
- Ekran kenar boşluğu: 16 px (küçük telefon) ve 20 px (büyük telefon).
- Dokunma hedefleri en az 44×44 pt (iOS) / 48×48 dp (Android).
- Kart köşe yarıçapı tutarlı (örn. 12 px); butonlar için tam yuvarlak veya 8 px (marka kararına göre, tek seçim).

### 6.5 Bileşen Kütüphanesi
Her bileşen tüm durumlarla (normal, basılı, devre dışı, yükleniyor, hata) tanımlanır:
- **Button:** primary, secondary, ghost, destructive. Boyutlar: sm, md, lg. Yükleniyor durumunda spinner ve sabit genişlik (zıplamayı önlemek için).
- **Input:** etiket üstte, yardımcı metin, hata mesajı altta. Odak durumu belirgin çerçeve.
- **ProductCard**, **ProductGallery**, **VariantPicker** (renk ve beden), **SizeChip**, **FilterChip**, **Badge**, **PriceTag**, **RatingStars**, **Stepper** (adet), **BottomSheet**, **EmptyState**, **Skeleton**, **Toast**, **Banner (kampanya)**, **Timeline** (kargo takibi), **Accordion** (checkout).
- Bileşenler `components/ui` altında, iş mantığı içermez.

### 6.6 Hareket ve Geri Bildirim
- Sayfa geçişleri: platform varsayılanı (iOS için sağdan kayma, Android için paylaşımlı eksen).
- Skeleton yükleme: içerik şekline uygun iskelet, shimmer yavaş ve hafif.
- Sepete ekleme: sepet rozeti büyüyüp küçülür, hafif titreşim (haptic).
- Favori: kalp ikonu kısa bir "pop" animasyonu.
- Pull-to-refresh: marka rengi ile.
- `Reduce Motion` ayarı açıksa animasyonlar sadeleştirilir.

### 6.7 Görsel Dili
- Fotoğraf stili: marka tutarlılığı (aynı ışık, aynı arka plan tonu). Ürün fotoğrafları kare veya 3:4, arka plan tutarlı.
- İkonlar: tek bir ikon seti (örn. Lucide veya Phosphor), 1.5–2 px çizgi kalınlığı.
- İllüstrasyon ve dekor: boş durumlar ve onboarding için marka çizgisine uygun, sade.

---

## 7. Erişilebilirlik (A11y)

- Tüm görseller için alt metin (ürün adı + renk + kısa tanım).
- VoiceOver ve TalkBack ile test edilir. Dokunma sırası mantıklı.
- Dinamik yazı boyutu (Dynamic Type / font ölçeği) desteklenir; metinler büyük boyutta kırılmalı, kesilmemeli.
- Form hataları yalnızca renkle değil, metin ve ikonla da belirtilir.
- Beden ve renk seçicileri ekran okuyucuda "Beden M, stokta" gibi açıklanır.
- Yeterli kontrast ve hedef boyutu (bölüm 6.2 ve 6.4).

---

## 8. Performans

- **Hedefler:** Soğuk açılış ilk etkileşim < 2 sn (orta segment Android), liste kaydırma 60 fps, PDP görseli ilk gösterim < 1 sn (önbellekte değilse düşük çözünürlüklü önizleme önce).
- Görseller: sunucuda boyutlandırma (cihaz genişliğine göre), WebP/AVIF, önbellekleme. Önbellekte yoksa blur-up önizleme.
- Liste: FlashList (veya FlatList optimizasyonları), `getItemLayout`, görünmeyen kartları bellekten çıkarma.
- Ağ: TanStack Query ile önbellek (ürün verisi 5 dk taze), arka planda yenileme, sayfalama.
- Çevrimdışı: son görüntülenen kategori ve ürünler önbellekte; sepet ve favoriler çevrimdışı çalışır.
- Paket boyutu: gereksiz kütüphane yok, Hermes motoru açık, kod bölme (lazy) ekran bazlı.

---

## 9. Güvenlik ve Gizlilik

- **KVKK:** Aydınlatma metni kayıt ve ilk veri toplamada gösterilir. Açık rıza ayrı onay kutusudur. Pazarlama izni varsayılan kapalıdır.
- **Veri minimizasyonu:** Yalnızca gerekli alanlar toplanır. Doğum tarihi isteğe bağlıdır (doğum günü kampanyası için).
- **Çocuk verisi:** Çocuğa ait veriler (ad, doğum ayı/yılı, boy, kilo, cinsiyet) yalnızca ebeveyn tarafından, ebeveynin hesabı altında girilir. Bu veriler reklam ve profilleme amacıyla kullanılmaz, üçüncü taraf analitiğine gönderilmez, loglanmaz. Çocuk verisi için ayrı bir açık rıza ve silme akışı tasarlanır. Veri ebeveyn tarafından silinirse ilgili çocuk profili tamamen kaldırılır.
- **Reklam ve izleme:** Çocuklara yönelik reklam kurallarına uyulur. Kişiselleştirilmiş reklam ve yeniden hedefleme için ayrı, varsayılan kapalı bir onay alınır.
- **Kimlik doğrulama:** Token'lar güvenli depolamada (iOS Keychain, Android Keystore, örn. expo-secure-store). Oturum yenileme otomatiktir.
- **Ödeme:** Kart verisi uygulamada işlenmez, saklanmaz, loglanmaz. PCI DSS sorumluluğu sağlayıcıdadır.
- **API:** Tüm uç noktalarda RLS veya yetki kontrolü. Fiyat ve stok sunucu tarafında doğrulanır. Rate limiting (özellikle giriş, OTP ve kupon denemeleri).
- **Loglama:** Kişisel veri ve token loglanmaz. Sentry'de PII temizleme açık.
- **Hesap silme:** Uygulama içinden erişilebilir. Store yönetmeliklerine uygun. Yasal saklama zorunlu kayıtlar (fatura vb.) ayrıca belirtilir.
- **Derin bağlantılar:** Yalnızca tanımlı yollar kabul edilir, parametreler doğrulanır.
- **Yönetim paneli:** Rol bazlı yetki (yönetici, içerik editörü, depo, müşteri hizmetleri). Denetim kaydı (audit log) tüm kritik işlemlerde.

---

## 10. Bildirimler

| Tür | Zorunlu mu | Örnek |
|---|---|---|
| Sipariş onayı | Evet | "Siparişin alındı. Sipariş no #12345" |
| Kargoya verildi | Evet | "Siparişin yola çıktı. Takip: ..." |
| Teslim edildi | Evet | "Siparişin teslim edildi. Ürünü değerlendir" |
| İade durumu | Evet | "İade talebin onaylandı" |
| Favori ürün indirimi | Hayır | "Favorine indirim geldi" |
| Stok gelince | Hayır | "Beklediğin beden M yeniden stokta" |
| Kampanya | Hayır (izin gerekli) | "Hafta sonu %30 indirim" |

- Bildirim izni, değer önerisi anında gösterilmez; kullanıcı ilk siparişini verdikten veya favori eklediğinden sonra açıklayıcı bir ekranla istenir.
- Sessiz saatler (örn. 22:00–08:00) için kampanya bildirimleri ertelenir.

---

## 11. Yönetim Paneli (Admin)

Next.js ile web tabanlı, mobil uygulamadan ayrı bir proje. Asgari kapsam:

- **Dashboard:** Günlük satış, sipariş sayısı, ortalama sepet tutarı, sepeti terk oranı, en çok satan ürünler.
- **Ürünler:** Ürün oluşturma/düzenleme, çoklu görsel yükleme (sürükle-bırak, sıralama), varyant matrisi (renk × beden), SKU, fiyat ve indirimli fiyat, toplu düzenleme (CSV içe/dışa aktarma), taslak ve yayın durumu.
- **Stok:** Varyant bazlı stok, düşük stok uyarısı, toplu stok güncelleme, sipariş ile senkron.
- **Siparişler:** Liste, filtreleme, durum değiştirme, kargo takip no girme (bildirim otomatik gider), iade işlemleri, fatura kesme entegrasyonu.
- **Kampanya ve içerik:** Banner yönetimi (yerleşim, zamanlama, mobil ve masaüstü görseli), koleksiyon oluşturma, kupon yönetimi (kullanım limiti, kişi başı limit, minimum tutar).
- **Kullanıcılar:** Müşteri listesi (rıza durumu dahil), sipariş geçmişi. Kişisel veri erişimleri denetim kaydına yazılır.
- **Yorumlar:** Moderasyon (onayla/reddet), fotoğraflı yorum yönetimi.
- **Ayarlar:** Kargo ücreti ve ücretsiz kargo eşiği, ödeme yöntemleri, yasal metinler, bildirim şablonları.

**Önemli:** Fiyat, stok ve banner değişiklikleri uygulamaya **yeniden yayın gerektirmeden** yansımalıdır (veri sunucudan çekilir).

---

## 12. Analitik ve Ölçüm

Takip edilecek olaylar (event):
- `app_open`, `signup_complete`, `login`
- `search_performed` (sorgu, sonuç sayısı)
- `product_viewed`, `variant_selected`, `size_guide_opened`
- `add_to_cart`, `remove_from_cart`, `add_to_favorites`
- `checkout_started`, `shipping_selected`, `payment_method_selected`, `payment_failed`, `order_completed`
- `coupon_applied`, `coupon_failed`
- `return_requested`, `review_submitted`
- `push_permission_granted`, `push_opened`

**Hedef metrikler:** Dönüşüm oranı (ziyaret → sipariş), sepete ekleme oranı, sepeti terk oranı (aşamalı), ödeme başarı oranı, ortalama sipariş değeri, D1/D7/D30 tutma, iade oranı (ürün ve beden bazlı), beden kaynaklı iade oranı (beden tablosu iyileştirmesi için).

Olaylar kişisel veri içermez; kullanıcı ID'si yalnızca rızaya bağlı olarak kullanılır.

---

## 13. Yasal ve Mağaza Yayını

- **Mesafeli satış sözleşmesi, ön bilgilendirme formu, iade koşulları, gizlilik politikası** uygulama içinde ve web sitesinde erişilebilir.
- **Ticaret bilgileri:** Ticaret sicil, vergi no, adres, iletişim (ürün detay veya ayarlar sayfasında).
- **Apple App Store:** Hesap silme zorunluluğu, "Giriş yap ile Apple" zorunluluğu (üçüncü taraf sosyal giriş varsa), ATT izin metni, gizlilik etiketleri (Privacy Nutrition Labels).
- **Google Play:** Veri güvenliği formu, hedef API seviyesi güncel, hesap silme bağlantısı.
- **Yayın öncesi:** İç test (TestFlight, Play Internal Testing), kapalı beta, gerçek cihazlarda ödeme testi (sandbox), kargo ve iade akışının uçtan uca testi.

---

## 14. Test Stratejisi

- **Birim testleri:** Fiyat hesaplama, kupon kuralları, kargo eşiği, form şemaları (Jest).
- **Bileşen testleri:** Kritik bileşenler (VariantPicker, Stepper, CheckoutForm) (React Native Testing Library).
- **Uçtan uca:** Maestro veya Detox ile kritik akışlar: kayıt/giriş, arama → ürün → sepet → ödeme (sandbox) → sipariş görüntüleme, iade talebi.
- **API testleri:** Edge Function'lar ve RLS kuralları için otomatik testler (aşırı satış, yetkisiz erişim senaryoları).
- **Manuel test:** Farklı ekran boyutları (küçük ve büyük telefon), eski Android sürümleri, koyu tema, Dynamic Type, düşük ağ (yavaş 3G simülasyonu), çevrimdışı davranış.
- **Yük testi:** Kampanya günü senaryosu (eşzamanlı sepet ve ödeme).

---

## 15. Yol Haritası (Geliştirme Fazları)

**Faz 0 — Hazırlık (1 hafta)**
- Marka kimliği, renk ve tipografi onayı, logo ve ürün fotoğrafı üretim standardı
- Ürün veri şablonu (CSV), beden tablosu standardı
- Ödeme sağlayıcı başvurusu ve kargo entegrasyonu anlaşmaları

**Faz 1 — Temel altyapı (2 hafta)**
- Proje kurulumu, lint, tip, ortam yapılandırması, CI
- Tasarım sistemi token'ları ve temel bileşenler
- Supabase şeması, RLS, kimlik doğrulama

**Faz 2 — Katalog (2–3 hafta)**
- Ana sayfa, kategori, PLP, filtre/sıralama, arama, PDP, favoriler

**Faz 3 — Satın alma (2–3 hafta)**
- Sepet, checkout, ödeme entegrasyonu, sipariş oluşturma, onay ekranı

**Faz 4 — Sipariş sonrası (2 hafta)**
- Sipariş geçmişi, kargo takibi, iade/değişim, bildirimler, e-arşiv fatura

**Faz 5 — Yönetim paneli (2–3 hafta, Faz 2'den itibaren paralel başlayabilir)**
- Ürün, stok, sipariş, banner, kupon, dashboard

**Faz 6 — Yayın hazırlığı (1–2 hafta)**
- Performans, erişilebilirlik, güvenlik taraması, mağaza metinleri ve ekran görüntüleri, beta testi, yayın

---

## 16. Geliştirme Kuralları (Claude Code için)

1. Önce bu dokümanı oku. Belirsiz bir konu varsa tahmin yerine açık bir soru sor veya işaretle (`TODO(spec):`).
2. Her özellik için önce veri modeli ve API sözleşmesi, sonra ekran yazılır.
3. Tüm metinler `i18n` anahtarlarıyla yazılır; ekranda sabit metin bırakma. Başlangıç dili Türkçe.
4. Renk, boşluk ve tipografi değerleri yalnızca token'lardan gelir. Bileşende ham hex veya piksel değeri yasak.
5. Her ekran: yükleniyor, boş, hata, çevrimdışı durumlarını içerir.
6. Ödeme, stok ve fiyat mantığı için test yazılmadan birleştirme yapılmaz.
7. Kişisel veri loglanmaz, token ve API anahtarları koda gömülmez (`.env` ve gizli değişkenler).
8. Commit'ler küçük ve anlamlı; her faz sonunda çalışan bir sürüm ve kısa değişiklik notu.
9. Erişilebilirlik etiketleri (`accessibilityLabel`, `accessibilityRole`) her etkileşimli bileşende zorunlu.
10. Performans: liste öğeleri `memo`, görseller boyutlandırılmış ve önbellekli, gereksiz yeniden render yok.

---

## 17. Kabul Kriterleri (Örnekler)

- Kullanıcı bir ürünü 3 dokunuşta (ana sayfa → ürün → sepete ekle) sepete ekleyebilmeli.
- Stokta olmayan beden seçilemez ama "Stok gelince haber ver" ile kayıt oluşturulabilmeli.
- Sepetteki fiyat ile ödeme anındaki fiyat farklıysa kullanıcıya açıkça gösterilmeli ve onayı alınmalı.
- Aynı anda son adet için iki ödeme gelirse yalnızca biri tamamlanmalı, diğerine anlaşılır hata dönmeli.
- Ödeme başarısız olduğunda sepet korunmalı ve kullanıcı aynı sepetle tekrar deneyebilmeli.
- Kullanıcı uygulama içinden hesabını silebilmeli ve silme sonrası kişisel veriler (yasal saklama hariç) kaldırılmalı.
- Koyu ve açık temada tüm ekranlar okunabilir; kontrast kurallarına uyulmalı.
- Ekran okuyucu ile sepete ekleme ve ödeme akışı tamamlanabilmeli.
- Ürün fiyatı ve stok, yönetim panelinden değiştirildikten sonra uygulamada yeniden yayın olmadan güncellenmeli.

---

## 18. Kararlar ve Standart Varsayılanlar

Aşağıdaki kararlar, sektör standartlarına (Türkiye'deki büyük giyim markalarının uygulamaları ve Mesafeli Sözleşmeler Yönetmeliği) göre alınmıştır. Marka sahibi değiştirmek isterse bu bölüm güncellenir.

| Konu | Karar |
|---|---|
| Ürün yaş aralığı | 0–3 yaş (yenidoğan dahil) |
| Ücretsiz kargo eşiği | 1000 TL ve üzeri |
| Kargo ücreti (eşik altı) | 49 TL |
| İlk sürüm ödeme yöntemi | Kredi kartı ve taksit (iyzico veya PayTR üzerinden) |
| İade süresi ve koşulu | 14 gün cayma hakkı, iade kargosu ücretsiz, hasarlı veya yanlış üründe ücretsiz, hijyen gerektiren ürünler hariç |
| Slogan (önerilen) | "Küçük adımlar, büyük konforlar" |
| Ana renk (önerilen) | Yumuşak mavi `#6FA8C8`, zemin `#FFFFFF`, yüzey `#F7F5F2`, metin `#1F1F1F` |
| Font (önerilen) | Başlık ve gövde için Inter veya Manrope (Türkçe karakter destekli) |
| Model çekimi | Çocuk modeller kullanılır, ebeveyn yazılı rıza alınır, yüz görünmeyen kadraj tercih edilir |
| Bebek bakım ürünleri | İlk sürümde yok, sonraki sürüme bırakıldı |
| İkinci el ve ürün değişim programı | Sonraki sürüm |
| Doğum listesi | Sonraki sürüm |
| Fiziksel mağaza | İlk sürümde yok, yalnızca çevrimiçi satış |
| Mevcut web sitesi | Yok kabul edildi, uygulama sıfırdan kurulur |
| Yönetim paneli rolleri | Yönetici, içerik editörü, depo ve sipariş, müşteri hizmetleri |
| Kargo firması | Yurtiçi veya Aras (entegrasyon sonra seçilir) |
| Uygunluk belgeleri | Portfolyo için zorunlu değil. Belge alanı "Demo" olarak gösterilir. |
| Proje türü | Portfolyo (bölüm 1.2) |

### Hâlâ senin tarafından gerekenler
- Yukarıdaki önerilerden değiştirmek istediklerin
- [x] Metin tonu: premium. Ürün metinleri kısa, sade ve özenli yazılır; abartılı sıfat ve ünlem kullanılmaz. Örnek: "Organik pamuktan, yumuşak dokulu body. Her gün için."

## 18.1 Kalan Onay Listesi (Eski)

- [ ] Marka fontu ve renk paleti kesinleşti mi?
- [ ] Mağaza içi satış (fiziksel mağaza) olacak mı? Olacaksa stok senkronizasyonu gerekli.
- [x] İlk sürümde yalnızca kredi kartı ve taksit sunulacak. Apple Pay / Google Pay, havale/EFT ve kapıda ödeme sonraki sürümlere bırakıldı.
- [x] Ücretsiz kargo eşiği 1000 TL olarak belirlendi.
- [x] 1000 TL altındaki siparişlerde kargo ücreti 49 TL.
- [ ] İade süresi ve ücretsiz iade koşulu nedir?
- [ ] Ürün fotoğrafları ve video hazır mı, yoksa fotoğraf çekimi planlanacak mı?
- [ ] Beden tablosu ve kalıp bilgisi standardı var mı?
- [ ] Sadakat programı ilk sürümde mi, sonrasında mı?
- [ ] Mevcut bir web sitesi var mı? Veri aktarımı (ürün, müşteri) gerekli mi?
- [ ] Yönetim paneli kaç kişi tarafından, hangi rollerle kullanılacak?
- [x] Ürün yaş aralığı 0–3 yaş (yenidoğan dahil) olarak belirlendi.
- [ ] Ürünlerin uygunluk belgeleri (TSE, test raporları) hazır mı? Hangi standartlar uygulanıyor?
- [ ] Ürün fotoğraflarında çocuk modeller kullanılacak mı? Model çekimi ve rıza süreci nasıl yönetilecek?
- [ ] Doğum listesi ve hediye paketi ilk sürümde mi, sonrasında mı?
- [ ] Bebek bakım ürünleri (ıslak mendil, bez vb.) de satılacak mı? Satılacaksa ayrı kategori ve kural seti gerekir.
- [ ] Kullanılmış ürün (ikinci el) veya ürün değişim programı planlanıyor mu?
