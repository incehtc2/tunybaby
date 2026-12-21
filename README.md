# Tuny Baby

0–3 yaş bebek ve çocuk giyimi için mobil e-ticaret uygulaması. **Portfolyo projesidir**; ürünler,
fiyatlar ve siparişler örnek veridir, gerçek ödeme alınmaz.

Spesifikasyon: [docs/spec/giyim-magazasi-mobil-app-spec.md](docs/spec/giyim-magazasi-mobil-app-spec.md)

## Yapı

```
apps/mobile        Expo (SDK 58) + Expo Router + TypeScript
apps/admin         Yönetim paneli: Next.js 16 (App Router) + Supabase + Tailwind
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
# Bilgisayarda tarayıcıda önizleme: sunucu açıkken http://localhost:8081 (ya da terminalde `w`)

# Yönetim paneli (http://localhost:3001)
cp apps/admin/.env.example apps/admin/.env.local    # aynı Supabase projesi
pnpm --filter @tuny/admin dev
```

Supabase şeması: `supabase/migrations/*.sql` dosyalarını sırayla Supabase SQL Editor'de çalıştırın
(veya `supabase db push`), demo veri için ardından `supabase/seed.sql`.

Panele ilk yöneticiyi eklemek için (hesap önce uygulamada veya Supabase Auth'ta oluşturulmuş olmalı),
SQL Editor'de bir kez çalıştırın; sonraki roller panelin **Personel** sayfasından verilir:

```sql
insert into public.staff_roles (user_id, role)
select id, 'admin' from auth.users where email = 'sizin@eposta.com';
```

Roller: yönetici, içerik editörü (ürün, banner, kupon, koleksiyon, yorum), depo (sipariş kargolama,
stok), müşteri hizmetleri (sipariş iptali, iadeler, müşteriler). Panel yalnızca yetkili menüleri gösterir;
asıl yetki veritabanında (RLS ve `admin_*` fonksiyonları) uygulanır.

## Komutlar

| Komut | Ne yapar |
|---|---|
| `pnpm test` | Tüm testler (kontrast, iş kuralları, RLS, bileşenler) |
| `pnpm lint` / `pnpm typecheck` | ESLint / TypeScript |
| `pnpm db:types` | Migration'lardan `Database` tipini üretir |
| `pnpm images:process` | `data/images/gelen/` içindeki ham görselleri manifest'e göre kırpıp WebP'ye çevirir (`data/images/demo/`) |
| `pnpm images:seed` | Manifest'ten `seed.sql`'deki görsel bölümünü üretir (ürün görselleri, banner ve kapak adresleri; fotoğrafsız ürünleri taslağa alır). Test, güncel olmayan bölümü yakalar |
| `pnpm images:upload` | İşlenmiş görselleri Supabase Storage'a yükler, ürün/banner/kapak kayıtlarına bağlar. `SUPABASE_URL` ve `SUPABASE_SECRET_KEY` ortam değişkenleri gerekir; önce `-- --check` ile doğrulayın |
| `pnpm ci` | CI'daki tüm kontroller |

## Mimari kararlar

- **Para birimi kuruş cinsinden tam sayı.** Kayan nokta hatası olmaz; veritabanı ile aynı birim.
- **Fiyat, stok ve sipariş yazımı yalnızca sunucuda.** RLS istemcinin sipariş oluşturmasını engeller;
  `stock_qty >= 0` kısıtı eşzamanlı son adet satışında aşırı satışı veritabanı seviyesinde durdurur (testli).
- **Rol ayrı tabloda.** Kullanıcı profilini güncelleyebilir ama rolünü değiştiremez; rıza alanları yalnızca
  değişmez geçmiş kaydı yazan `set_consent()` ile değişir.
- **Çocuk verisi minimum.** Yalnızca doğum ayı/yılı; personel dahil kimse göremez (RLS testli).
- **Oturum Keychain/Keystore'da.** Supabase oturumu SecureStore boyut sınırı için parçalanarak saklanır.
- **Şampanya altın metin için kullanılmaz.** `#C4A468` kremde 2.13:1; altın metin için `#7A5A22` (5.69:1).
  Bütün renk çiftleri testte doğrulanır. Panel aynı token'ları CSS değişkeni olarak kullanır.
- **Docker'sız veritabanı testi.** PGlite (WASM Postgres) üzerinde Supabase'in auth şeması taklit edilir;
  RLS politikaları gerçek rollerle test edilir.
- **Panel `service_role` kullanmaz.** Personel kendi oturumuyla çalışır; çok tablolu işlemler (kargolama,
  iptal, iade, toplu stok, CSV içe aktarma) tek işlemli, rol kontrollü Postgres fonksiyonlarındadır.
  Müşteri verisine her erişim denetim kaydına (`pii_read`) yazılır.
