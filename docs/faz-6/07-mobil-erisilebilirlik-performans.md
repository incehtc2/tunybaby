# Faz 6 · Mobil performans ve erişilebilirlik

Spec §8 performansta "ölçülebilir sonuçlar", §7 ve §16.9 erişilebilirlikte zorunlu etiketler ister.
Bu belge yapılan ölçümleri, düzeltmeleri ve bunları kalıcı kılan otomatik kontrolleri listeler.

## 1. Paket boyutu: Lucide ikonları

**Bulgu.** `import { Heart } from 'lucide-react-native'` biçimindeki kök importlar, Metro'nun kullanılmayan
ikonları ayıklayamaması nedeniyle kütüphanenin tamamını (5.048 ikon) pakete ekliyordu. Uygulama yalnızca
55 ikon kullanıyor. Pakette hiç kullanılmayan ikon adları ("volleyball", "tractor") bulunuyordu.

**Düzeltme.** `scripts/gen-icons.mjs` kaynak koddaki ikon kullanımlarını toplayıp her ikonu kendi
dosyasından içe aktaran `src/components/ui/icons.ts` modülünü üretir. Ad → dosya eşlemesi Lucide'nin kendi
indeksinden okunur (takma adlar dahil, ör. `AlertTriangle` → `triangle-exclamation-point`).

**Ölçüm** (`expo export --platform android`, aynı kod, yalnızca import biçimi farklı):

| | Önce | Sonra | Fark |
|---|---|---|---|
| Modül sayısı | 4.233 | 2.089 | −%51 |
| JS paketi (bytecode'suz) | 6,27 MB | 3,97 MB | −%37 |
| Hermes paketi (.hbc) | 8,65 MB | 6,10 MB | −%30 |
| Paketleme süresi | 22 sn | 12,5 sn | −%43 |
| Kullanılmayan Lucide ikonu | var | 0 | |

**Kalıcılık.** ESLint, mobilde kök `lucide-react-native` değer importunu yasaklar (tip importu serbest).
`pnpm lint` önce `gen-icons.mjs --check` çalıştırır; `icons.ts` güncel değilse CI kırılır.

## 2. Liste ve görsel performansı (mevcut durum)

| Spec §8 maddesi | Uygulama |
|---|---|
| Liste 60 fps | Tüm ürün listeleri `FlashList` (v2, hücre geri dönüşümü); `ProductCard` `memo`, geri çağrılar kimlikle değil id/slug ile |
| Görseller boyutlandırılmış ve önbellekli | `expo-image`, `cachePolicy="memory-disk"`, `recyclingKey`; blurhash ile blur-up önizleme |
| Önbellek (ürün verisi 5 dk taze) | TanStack Query `staleTime: 5 dk`, `offlineFirst` |
| Çevrimdışı | Son görüntülenen veri önbellekten; sepet ve favoriler cihazda (kv-store); çevrimdışı şeridi |
| Hermes | Expo SDK 58 varsayılanı (paket .hbc olarak üretiliyor) |
| Gereksiz yeniden render yok | React Compiler kuralları (`react-hooks` v6) lint'te hata seviyesinde |

`TODO(spec)`: Soğuk açılış (< 2 sn) ve kaydırma fps'i yalnızca gerçek orta segment Android cihazda
ölçülebilir; beta planındaki cihaz matrisiyle ölçülüp bu tabloya eklenecek.

## 3. Erişilebilirlik denetimi

`scripts/a11y-audit.mjs`, TypeScript derleyicisiyle tüm `.tsx` dosyalarındaki etkileşimli öğeleri tarar:

- `Pressable`/`Touchable*`: `accessibilityRole` zorunlu; içerik yalnızca metin değilse `accessibilityLabel` zorunlu.
- `TextInput`: `accessibilityLabel` zorunlu (placeholder etiket sayılmaz).

**İlk çalıştırma:** 33 öğede 2 bulgu. "Bedenini bul" bağlantısı (ikon + metin) ve sıralama seçenekleri
(metin + onay ikonu) açık etiketten yoksundu. İkisi düzeltildi; şimdi 33/33 temiz. Denetim `pnpm lint`'in
parçasıdır; etiketsiz bir buton eklemek CI'ı kırar.

Diğer erişilebilirlik özellikleri (önceki fazlardan):

| Konu | Durum |
|---|---|
| Kontrast (spec §6.2) | Tüm renk çiftleri `packages/tokens` testlerinde WCAG AA ile doğrulanır |
| Dynamic Type (§7) | `Text` `allowFontScaling`, `maxFontSizeMultiplier=2`; sabit yükseklik yerine `minHeight` |
| Dokunma hedefi (§6.4) | `IconButton`, beden çipi, adet düğmeleri 48×48; küçük çipler `hitSlop` ile 48'e tamamlanır |
| Renk tek başına bilgi taşımaz | Stok, indirim, hata, zaman çizelgesi adımları metinle de söylenir (`Timeline` testli) |
| Ekran okuyucu özetleri | Ürün kartı, fiyat, beden çipi, adet seçici, fiyat kaydırıcısı (testli) |
| Reduce Motion (§6.6) | Banner otomatik kaydırması kapalı, iskelet nabzı durur, rozet ve onay animasyonları atlanır, alt sayfa kayma yerine solma |

`TODO(spec)`: VoiceOver/TalkBack ile uçtan uca sepete ekleme ve ödeme akışı (spec §17) gerçek cihazda
beta planının erişilebilirlik turunda yapılacak.

## 4. Marka görselleri

`scripts/gen-brand-assets.mjs` logodan (`assets/brand/logo.webp`) uygulama ikonu, Android uyarlanabilir
ikon katmanları (ön plan, zemin, tek renkli), açılış görseli ve favicon üretir. Kâğıt dokusu küçük boyutta
kirli göründüğü için altın çizgiler parlaklık eşiğiyle maskelenir; çizgi rengi `accent`, zemin `background`
token'ıdır. İkonda yalnızca amblem (hilal, ayıcık, yıldızlar) kullanılır; "TUNY BABY" yazısı okunabildiği
açılış ekranındadır. Yerel zemin renklerinin token'larla eşitliği `src/lib/app-config.test.ts` ile doğrulanır.

## 5. EAS yapılandırması

`apps/mobile/eas.json`:

| Profil | Dağıtım | Ortam | Not |
|---|---|---|---|
| `preview` | İç dağıtım (Android APK, iOS ad-hoc) | `staging` | Beta testçilerine link ile |
| `production` | Mağaza | `production` | Sürüm numarası EAS'ta otomatik artar |

Hesaba özgü değerler koda gömülmez (spec §16.7); `app.config.ts` ortamdan okur:
`EAS_PROJECT_ID`, `EXPO_OWNER`, `APP_BUNDLE_ID`. Supabase değişkenleri EAS ortamlarına
(`preview`, `production`) `EXPO_PUBLIC_*` olarak girilir.

İlk preview build (kullanıcının Expo hesabıyla):

```bash
cd apps/mobile
pnpm dlx eas-cli@latest login
pnpm dlx eas-cli@latest init                 # EAS_PROJECT_ID üretir
pnpm dlx eas-cli@latest env:create --environment preview --name EXPO_PUBLIC_SUPABASE_URL --value https://<ref>.supabase.co
pnpm dlx eas-cli@latest env:create --environment preview --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value sb_publishable_...
pnpm dlx eas-cli@latest build --profile preview --platform android
```

`TODO(spec)`: Geliştirme istemcisi (`expo-dev-client`) ve OTA güncellemeleri (`expo-updates`) eklenmedi;
portfolyo demosu için preview build yeterli.
