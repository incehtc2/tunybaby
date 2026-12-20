# Faz 0 · Ürün Veri Şablonu (CSV)

Şablonlar: [`data/templates/products.csv`](../../data/templates/products.csv),
[`data/templates/variants.csv`](../../data/templates/variants.csv).
Yönetim panelindeki CSV içe/dışa aktarma (spec §11) bu biçimi kullanır.

Ürün ve varyant ayrı dosyalarda tutulur: her ürün bir satır, her renk × beden kombinasyonu bir varyant satırıdır.
İki dosya `product_slug` üzerinden bağlanır.

## products.csv
| Sütun | Zorunlu | Biçim | Not |
|---|---|---|---|
| `slug` | ✔ | `kucuk-harf-tire` | Benzersiz. URL ve derin bağlantıda kullanılır |
| `name` | ✔ | metin, en fazla 80 karakter | Premium ton, ünlem yok |
| `description` | ✔ | metin | Kısa açıklama, 1–2 cümle |
| `category_slug` | ✔ | kategori slug | `categories` tablosunda bulunmalı |
| `price` | ✔ | `349.90` | TRY, ondalık ayırıcı nokta |
| `compare_at_price` | | `449.90` | İndirim öncesi fiyat. `price` değerinden büyük olmalı |
| `fabric_composition` | ✔ | metin | "%100 organik pamuk" |
| `closure_type` | ✔ | `snap`, `zipper`, `button`, `back_closure`, `none` | Dikiş ve kapama tipi |
| `has_cords` | ✔ | `true`/`false` | Boyun veya bel ipi. `true` ise PDP'de güvenlik uyarısı gösterilir |
| `wash_temp_c` | ✔ | `30`, `40`, `60` | |
| `care_codes` | ✔ | `wash_30;no_bleach;tumble_low;iron_low` | Bakım ikonları, `;` ile ayrılır |
| `fit_type` | | `slim`, `regular`, `relaxed` | |
| `usage_warning` | | metin | |
| `safety_tags` | | `skin_friendly;organic;buttonless` | Filtrelenebilir etiketler, `;` ile ayrılır |
| `gender` | ✔ | `girl`, `boy`, `unisex` | |
| `origin_country` | | ISO-2 | "TR" |
| `is_active` | ✔ | `true`/`false` | Taslak ürün için `false` |

## variants.csv
| Sütun | Zorunlu | Biçim |
|---|---|---|
| `product_slug` | ✔ | products.slug |
| `sku` | ✔ | `TB-{ÜRÜN}-{RENK}-{BEDEN}`, ör. `TB-BODY01-MAV-3-6M` |
| `color_name` | ✔ | "Buz mavisi" |
| `color_hex` | ✔ | `#CFE3EE` |
| `pattern` | | "Puantiyeli" (desen renkten ayrı yönetilir, spec §1.1) |
| `size_code` | ✔ | `0-3m` … `2-3y` (bkz. beden standardı) |
| `price_override` | | Boş bırakılırsa ürün fiyatı geçerlidir |
| `stock_qty` | ✔ | 0 veya daha büyük tam sayı |
| `chest_cm`, `length_cm`, `sleeve_cm` | | Düz serim ölçüsü |

Doğrulama şeması: `packages/domain/src/catalog/csv-schema.ts` (Zod). Aynı şema panelde ve seed betiğinde kullanılır,
şablon dosyalarının şemaya uyduğu testle kontrol edilir.
