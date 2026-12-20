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

## Renk ve erişilebilirlik kararı

Önerilen ana renk `#6FA8C8` (yumuşak mavi) beyaz zeminde **2.59:1** kontrast verir.
Bu, WCAG 2.1 AA metin (4.5:1) ve ikon/UI (3:1) eşiklerinin altındadır. Bu nedenle rol ayrımı yapıldı:

| Token | Açık tema | Kullanım | Kontrast |
|---|---|---|---|
| `primary` | `#6FA8C8` | Dolgu: birincil buton zemini, seçili çip, ilerleme çubuğu | Üzerinde `#1F1F1F` metin: 6.37:1 |
| `primaryStrong` | `#2F6F91` | Metin, bağlantı, ikon, odak çerçevesi | Beyazda 5.52:1, `#F7F5F2` üzerinde 5.45:1 |
| `onPrimary` | `#1F1F1F` | Birincil buton metni | 6.37:1 |
| `background` | `#FFFFFF` | Sayfa zemini | |
| `surface` | `#F7F5F2` | Kart ve sheet zemini (sıcak kağıt) | `#1F1F1F` ile 15.15:1 |
| `textSecondary` | `#5E5A55` | İkincil metin | `#F7F5F2` üzerinde 6.29:1 |
| `textTertiary` | `#716B64` | Yardımcı metin | Her iki zeminde ≥ 4.5:1 |

Koyu temada zemin `#14181B`, yüzey `#1C2125`. `primary` koyu zeminde 6.90:1 verdiği için koyu temada
metin olarak da kullanılabilir. Tüm çiftler `packages/tokens` testlerinde **otomatik doğrulanır**:
bir token değişip eşiğin altına düşerse CI kırılır.

Renk tek başına bilgi taşımaz. Stok, indirim ve hata durumları her zaman metinle de gösterilir (spec §6.2).

## Tipografi
- **Font: Manrope** (başlık ve gövde). Türkçe karakter desteği tam (ş ğ ı İ ö ü ç). Yuvarlak hatları
  bebek markasına sıcaklık katıyor, premium tonu da bozmuyor. Yedek font Inter.
- Ağırlıklar yalnızca **400** ve **600** (spec §6.3).
- Ölçek: 12 · 14 · 16 · 18 · 22 · 28 · 34. Gövde metni 16.
- Fiyatlar `tabular-nums`.

## Biçim
- 4 px grid. Kart köşesi 12, buton **tam yuvarlak** (pill). Tek seçim yapıldı: yumuşak, bebek ürünüyle uyumlu.
- İkon seti: **Lucide**, 1.75 px çizgi.
- Hareket: 200–300 ms, ease-out. Reduce Motion açıkken sadeleşir.

## Logo
`TODO(spec): Logo dosyası yok (§0 LOGO_YOLU).` Geçici olarak Manrope 600 ile yazılmış
"tuny baby" kelime markası kullanılır. Gerçek logo geldiğinde `apps/mobile/assets/brand/` altına konur.

## Görsel üretim standardı
Spec §1.1 çocuk model fotoğrafı öngörür; §1.2 (portfolyo) ise **gerçek kişi ve çocuk fotoğrafını yasaklar**.
Portfolyo kapsamında §1.2 geçerlidir:

- Ürün görselleri: düz serim (flat-lay) çizim veya yapay zekâ üretimi ürün görseli. İnsan figürü yok.
- Arka plan: `#F7F5F2`, yumuşak tek yönlü ışık, hafif gölge.
- Oran: **3:4**, kaynak en az 1500×2000 px. Uygulamada sunucu tarafında boyutlandırılır (WebP).
- Her görselde alt metin: ürün adı + renk + kısa tanım (spec §7).
- Banner: mobil için ayrı kırpım, 4:5.
- Tüm görsel ve verilerde "Demo" işareti (spec §1.2).
