# Faz 6 · Güvenlik taraması

Tarih: 2026-12-21 · Kapsam: Supabase şeması, yönetim paneli, bağımlılıklar. Mobil uygulamanın
kod içi incelemesi `07-mobil-erisilebilirlik-performans.md` ile birlikte yürütülür.

## Sonuç

Yüksek veya kritik bulgu yok. Orta seviye 12 bağımlılık uyarısı yalnızca mobil test araçlarında ve
SVG ayrıştırıcısında; kullanıcı girdisine açık değil (aşağıda).

## Veritabanı (otomatik, `supabase/tests/security.test.ts`)

Bu kurallar her CI çalışmasında doğrulanır; yeni bir migration bozarsa CI kırılır.

| Kural | Durum |
|---|---|
| `public` şemasındaki her tabloda RLS açık | ✓ |
| Anonim role hiçbir yazma politikası yok | ✓ |
| Görünümler `security_invoker` ile çalışır (RLS atlanmaz) | ✓ |
| Hassas tablolar (denetim kaydı, roller, rıza, çocuk profili, adres, sipariş, ödeme, kupon, bildirim) anonim kullanıcıya okunmaz | ✓ |
| Tüm `SECURITY DEFINER` fonksiyonlar sabit `search_path` ile | ✓ |
| Anonim kullanıcının çalıştırabildiği yetkili fonksiyonlar: sepet teklifi ve eski misafir siparişlerinin sorgusu (7 adet, liste testte). Sipariş ve ödeme giriş ister | ✓ |
| `admin_*` fonksiyonları anonim kullanıcıya kapalı; içeride rol kontrolü (`require_staff`) | ✓ |
| Bildirim üretme, denetim kaydı yazma, ödemeyi kesinleştirme giriş yapmış kullanıcıya da kapalı | ✓ |

Önceki fazlardan gelen ilgili testler: aşırı satış (eşzamanlı son adet), müşterinin fiyat değiştirememesi,
depo rolünün yalnızca stok değiştirebilmesi, çocuk profillerinin personele kapalı olması, hesap silme,
kişisel veri erişiminin denetim kaydına yazılması (`rls.test.ts`, `checkout.test.ts`, `admin.test.ts`).

## Yönetim paneli

- **Kimlik:** Supabase oturumu, her istekte `getClaims()` ile doğrulanır (proxy). `service_role` anahtarı
  panelde yok; personel kendi oturumuyla çalışır, yetki veritabanındadır.
- **Yetkisiz bölüm** 404 döner (varlığı açık edilmez). Menü yalnızca yetkili bölümleri gösterir.
- **Giriş:** hesabın var olup olmadığı açık edilmez (tek genel mesaj); rolsüz hesabın oturumu kapatılır.
- **Hata mesajları:** veritabanının ham hata metni kullanıcıya gösterilmez; yalnızca bilinen kodlar çevrilir.
- **CSV:** dışa aktarmada formül enjeksiyonu (`=`, `+`, `-`, `@`) etkisizleştirilir; içe aktarma 2 MB sınırlı
  ve satır satır doğrulanır, tek işlemde yazılır.
- **Başlıklar** (yerelde production sunucusunda doğrulandı):
  `Content-Security-Policy` (çerçevelenme, harici betik/bağlantı, form yönlendirme kapalı),
  `X-Frame-Options: DENY`, `Strict-Transport-Security`, `Permissions-Policy`, `X-Content-Type-Options`,
  `Referrer-Policy: same-origin`, `X-Robots-Tag: noindex`.
- **Bilinen sınır:** Next.js hidrasyon betikleri satır içi olduğu için CSP'de `script-src 'unsafe-inline'`
  var. Nonce tabanlı sıkı CSP yayın sonrası iyileştirme olarak listelendi.

## Bağımlılıklar (`pnpm audit`, 2026-12-21)

| Paket | Seviye | Nereden | Risk değerlendirmesi |
|---|---|---|---|
| `glob`, `minimatch` (5 uyarı) | Orta | `jest` (yalnızca geliştirme) | Uygulamaya girmez; test çalıştırıcısı yalnızca kendi dosyalarımızı tarar. |
| `css-what` (3 uyarı) | Orta | `react-native-svg` → `css-select` | Yalnızca uygulamanın kendi SVG'lerindeki CSS ayrıştırılır; kullanıcıdan SVG alınmaz. |

Öneri: üst paketler güncellendiğinde kendiliğinden kapanır. Beklemek istenmezse kök `package.json`'a
`pnpm.overrides` eklenebilir (mobil test çalıştırıcısıyla uyumluluk denenmeli).

## Elle kontrol listesi (yayından önce)

- [ ] Supabase: e-posta doğrulaması açık, şifre en az 8 karakter, sızdırılmış şifre koruması açık.
- [ ] Supabase: Auth için hız sınırları (giriş, OTP) varsayılan veya daha sıkı (spec §9).
- [ ] Supabase: `service_role` / secret anahtar hiçbir istemcide yok (mobil `env.ts` bunu engeller).
- [ ] Vercel: panel ortam değişkenleri yalnızca publishable key; önizleme dağıtımları parola korumalı.
- [ ] İlk yönetici dışında personel rolleri panelden, gerektiği kadar verilir.
