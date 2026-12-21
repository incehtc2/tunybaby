# Faz 0 · Marka Kimliği ve Tasarım Temeli

Kaynak: spec §0, §6, §18. Bu belge token'ların (`packages/tokens`) gerekçesidir.

## Ton
**Premium, sakin, özenli.** Kısa cümleler, abartılı sıfat ve ünlem yok (spec §18).
Örnek: "Organik pamuktan, yumuşak dokulu body. Her gün için."

| Yap | Yapma |
|---|---|
| "Bedenini bul" | "Hemen bedenini keşfet!!" |
| "Bu beden şu an stokta yok." | "Eyvah! Tükendi :(" |
| "Siparişin alındı." | "Harika! Siparişin bizde!" |

## Stil
Kaynak: Gemini ile oluşturulan stil kılavuzu ve logo (`apps/mobile/assets/brand/logo.webp`).
0–3 yaş lüks bebek giyimi için **sıcak krem keten zemin**, **şampanya altın tipografi** ve zarif çizgisel
illüstrasyon dili.

| Yap | Yapma |
|---|---|
| Altın ve şampanya tonlarında zarif yazı ve ikon detayları | Sert, doygun renkler veya yüksek kontrastlı siyah bloklar |
| Yumuşak, sıcak krem ve bej yüzeylerle premium ve bebeksi hissi korumak | Referans görseldeki metin ve sahne öğelerini birebir kopyalamak |
| Dengeli, sade ve ortalanmış kompozisyon | Kalabalık, sıkışık yerleşim |

## Renk ve erişilebilirlik kararı

Stil paletindeki üç ana renk: şampanya altın `#C4A468`, krem `#F7F2EA`, koyu altın `#A27D45`.
Şampanya altın kremde yalnızca **2.13:1**, koyu altın ise **3.39:1** kontrast verir. İkisi de WCAG 2.1 AA
metin eşiğinin (4.5:1) altındadır. Bu nedenle rol ayrımı yapıldı:

| Token | Açık tema | Kullanım | Kontrast |
|---|---|---|---|
| `primary` | `#C4A468` | Dolgu: birincil buton zemini, seçili çip, ilerleme çubuğu | Üzerinde `#2B241B` metin: 6.46:1 |
| `onPrimary` | `#2B241B` | Birincil buton metni | 6.46:1 |
| `primaryStrong` | `#7A5A22` | Altın metin, bağlantı, ikon, odak çerçevesi | Kremde 5.69:1, yüzeyde 5.17:1 |
| `accent` | `#A27D45` | Yalnızca süs, ayraç, dekoratif ikon. **Normal metinde kullanılmaz** | Kremde 3.39:1, yüzeyde 3.08:1 (≥ 3:1 UI) |
| `background` | `#F7F2EA` | Sayfa zemini (krem keten) | |
| `surface` | `#EFE7DA` | Kart ve sheet zemini (bej) | `#2B241B` ile 12.48:1 |
| `textPrimary` | `#2B241B` | Ana metin (siyah yerine sıcak koyu kahve) | |
| `textSecondary` | `#5F5547` | İkincil metin | Yüzeyde 5.95:1 |
| `textTertiary` | `#6E6354` | Yardımcı metin | Kremde 5.27:1, yüzeyde 4.79:1 |

Koyu temada zemin `#1A1612` (kahve-siyah), yüzey `#221D18`. Altın `#C9A35E` koyu zeminde 7.61:1 verdiği
için koyu temada dolgu olarak kullanılır; metin ve bağlantı rengi `#DDBF85`'tir. Tüm çiftler
`packages/tokens` testlerinde **otomatik doğrulanır**: bir token değişip eşiğin altına düşerse CI kırılır.

Renk tek başına bilgi taşımaz. Stok, indirim ve hata durumları her zaman metinle de gösterilir (spec §6.2).

## Tipografi
- **Başlık: Cormorant Garamond 600.** Logodaki zarif serifle uyumlu. Yalnızca `display`, `title` ve
  `heading` stillerinde kullanılır. x-yüksekliği küçük olduğu için başlık boyutları bir kademe büyük
  tutulur: 38 · 32 · 25.
- **Gövde ve arayüz: Montserrat 400 / 600.** Buton, etiket, form ve alt başlıklarda okunurluk için kullanılır.
- İki font da Türkçe karakterleri tam destekler (ş ğ ı İ ö ü ç).
- Ağırlıklar yalnızca **400** ve **600** (spec §6.3).
- Gövde ölçeği: 12 · 14 · 16 · 18. Gövde metni 16.
- Büyük harfli kısa etiketler (`overline`) logodaki "PREMIUM BABYWEAR" satırı gibi 1.6 harf aralığıyla yazılır.
- Fiyatlar `tabular-nums`.

## Biçim
- 4 px grid. Kart köşesi 12, buton **tam yuvarlak** (pill). Tek seçim yapıldı: yumuşak, bebek ürünüyle uyumlu.
- İkon seti: **Lucide**, 1.75 px çizgi.
- Hareket: 200–300 ms, ease-out. Reduce Motion açıkken sadeleşir.

## Logo
Dosya: `apps/mobile/assets/brand/logo.webp` (1024 px, 2026-12-21'de yenilendi). Başlıklar için yatay
sürüm `logo-horizontal.png` (beyaz-saydam; rengi temadan). İkonlar ve açılış görseli `pnpm --filter @tuny/mobile exec node scripts/gen-brand-assets.mjs` ile üretilir. Hilal üzerinde uyuyan ayıcık, zeytin dalı ve yıldızlar;
şampanya altın çizgi illüstrasyon. Altında Cormorant benzeri serif "TUNY BABY" ve aralıklı "PREMIUM BABYWEAR".

## Görsel üretim standardı
Spec §1.1 çocuk model fotoğrafı öngörür; §1.2 (portfolyo) ise **gerçek kişi ve çocuk fotoğrafını yasaklar**.
Portfolyo kapsamında §1.2 geçerlidir:

- Ürün görselleri: düz serim (flat-lay) çizim veya yapay zekâ üretimi ürün görseli.
- **İstisna (karar: 2026-12-21, proje sahibi):** Yapay zekâyla **üretilmiş** görsellerde bebek ve çocuk
  figürü kullanılabilir (ürün ve banner). Gerçek kişi ve gerçek çocuk fotoğrafı yine kullanılmaz.
  Ürün kartında öncelik düz serim görseldedir; figürlü görsel ikinci sırada gösterilir.
- Arka plan: `#F3EDE3` (krem), yumuşak tek yönlü ışık, hafif gölge.
- Oran: **3:4**, kaynak en az 1500×2000 px. Uygulamada sunucu tarafında boyutlandırılır (WebP).
- Her görselde alt metin: ürün adı + renk + kısa tanım (spec §7).
- Banner: masaüstü 16:7, mobil için ayrı kırpım 4:5. Üstünde başlık ve köşede logo olan kare tanıtım
  görselleri kırpılmaz (yazı ve logo bütün kalır).
- Demo görsellerinin kaynağı ve eşleştirmesi: `data/images/manifest.json`. İşleme ve yükleme için README
  "Komutlar" bölümüne bakın.
- Tüm görsel ve verilerde "Demo" işareti (spec §1.2).
