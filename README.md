# Tuny Baby

0–3 yaş bebek ve çocuk giyimi için mobil e-ticaret uygulaması. **Portfolyo projesidir**; ürünler,
fiyatlar ve siparişler örnek veridir, gerçek ödeme alınmaz.

Spesifikasyon: [docs/spec/giyim-magazasi-mobil-app-spec.md](docs/spec/giyim-magazasi-mobil-app-spec.md)

## Yapı

```
apps/mobile        Expo (SDK 58) + Expo Router + TypeScript
packages/tokens    Tasarım token'ları + otomatik WCAG kontrast testleri
packages/domain    Paylaşılan iş kuralları: beden önerisi, fiyat/kargo, Zod şemaları, Database tipi
supabase           Migration'lar, RLS, seed, PGlite ile Docker'sız veritabanı testleri
data/templates     Ürün ve varyant CSV şablonları
docs/faz-0         Marka, beden standardı, veri şablonu, ödeme/kargo kararları
```

## Kurulum

```bash
pnpm install
cp apps/mobile/.env.example apps/mobile/.env.local   # Supabase URL + publishable key
pnpm --filter @tuny/mobile start
```

Supabase şeması: `supabase/migrations/*.sql` dosyalarını sırayla Supabase SQL Editor'de çalıştırın
(veya `supabase db push`), demo veri için ardından `supabase/seed.sql`.

## Komutlar

| Komut | Ne yapar |
|---|---|
| `pnpm test` | Tüm testler (kontrast, iş kuralları, RLS, bileşenler) |
| `pnpm lint` / `pnpm typecheck` | ESLint / TypeScript |
| `pnpm db:types` | Migration'lardan `Database` tipini üretir |
| `pnpm ci` | CI'daki tüm kontroller |

## Mimari kararlar

- **Para birimi kuruş cinsinden tam sayı.** Kayan nokta hatası olmaz; veritabanı ile aynı birim.
- **Fiyat, stok ve sipariş yazımı yalnızca sunucuda.** RLS istemcinin sipariş oluşturmasını engeller;
  `stock_qty >= 0` kısıtı eşzamanlı son adet satışında aşırı satışı veritabanı seviyesinde durdurur (testli).
- **Rol ayrı tabloda.** Kullanıcı profilini güncelleyebilir ama rolünü değiştiremez; rıza alanları yalnızca
  değişmez geçmiş kaydı yazan `set_consent()` ile değişir.
- **Çocuk verisi minimum.** Yalnızca doğum ayı/yılı; personel dahil kimse göremez (RLS testli).
- **Oturum Keychain/Keystore'da.** Supabase oturumu SecureStore boyut sınırı için parçalanarak saklanır.
- **Ana marka rengi metin için kullanılmaz.** `#6FA8C8` beyazda 2.59:1; metin için `#2F6F91` (5.52:1).
  Bütün renk çiftleri testte doğrulanır.
- **Docker'sız veritabanı testi.** PGlite (WASM Postgres) üzerinde Supabase'in auth şeması taklit edilir;
  RLS politikaları gerçek rollerle test edilir.
