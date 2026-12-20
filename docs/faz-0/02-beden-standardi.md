# Faz 0 · Beden Tablosu Standardı

Tek doğru kaynak: `packages/domain/src/size/size-chart.ts`. Uygulama, yönetim paneli ve seed verisi
bu tabloyu kullanır. Değerler spec §1.1'deki tablodan alındı.

| Kod | Etiket | Boy (cm) | Kilo (kg) | Yaş (ay) |
|---|---|---|---|---|
| `0-3m` | 0–3 ay | 50–56 | 3–5 | 0–3 |
| `3-6m` | 3–6 ay | 56–62 | 5–7 | 3–6 |
| `6-9m` | 6–9 ay | 68–74 | 7–9 | 6–9 |
| `9-12m` | 9–12 ay | 74–80 | 9–10,5 | 9–12 |
| `12-18m` | 12–18 ay | 80–86 | 10–12 | 12–18 |
| `18-24m` | 18–24 ay | 86–92 | 12–13,5 | 18–24 |
| `2-3y` | 2–3 yaş | 92–98 | 13–15 | 24–36 |

## Spec'teki tutarsızlıklar

- `TODO(spec):` **62–68 cm boşluğu.** 3–6 ay 62'de bitiyor, 6–9 ay 68'de başlıyor; bu aralıktaki bir bebek
  için tabloda beden yok. Öneri aracı bu durumda **bir üst bedeni** önerir (büyüyen çocuk ilkesi) ve
  sonucu "aralık dışı, tahmini" olarak işaretler. Marka kalıp tablosu gelince düzeltilmeli. Muhtemel doğru değer `6–9 ay: 62–68`.
- `TODO(spec):` §1.1'deki örnek (`6–9 ay, 66–72 cm, 6–9 kg`) tablodan farklı. Tablo esas alındı.
- Sınır değerler (ör. 56 cm hem 0–3 hem 3–6 ayda) **üst bedene** atanır.
- Kilo aralıklarında 9–10,5 / 10–12 örtüşmesi var. Kilo yalnızca boy girilmediğinde kullanılır.

## Öneri kuralları (spec §1.1: "yönlendirici, kesin değil")
1. Boy varsa belirleyici odur. Kilo yalnızca destekleyici bilgidir.
2. Boy aralık içindeyse sonuç `exact`. Boşlukta kalırsa üst beden önerilir ve sonuç `between` olur.
3. Boy tablonun dışındaysa en yakın uç beden önerilir, sonuç `outOfRange`.
4. Yalnızca kilo varsa kilo aralığına bakılır, sonuç `weightOnly`.
5. Yalnızca yaş (doğum ayı/yılı) varsa yaşa göre etiket seçilir, sonuç `ageOnly`.
6. Ekranda her zaman "Bu öneri yönlendiricidir" notu gösterilir.

## Ürün ölçüsü (düz serim)
Her varyantta isteğe bağlı olarak `chest_cm`, `length_cm`, `sleeve_cm` tutulur. Model fotoğrafı beden
bilgisi vermediği için (spec §1.1) bu ölçüler PDP'de gösterilir.
