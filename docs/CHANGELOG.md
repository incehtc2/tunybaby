# Değişiklik Notları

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
