/**
 * Türkçe arama normalizasyonu (spec §5.4: yazım hatası toleransı).
 * "Şapka", "sapka", "ŞAPKA" ve "şapka" aynı sonuca gider; "İ/ı" sorunları ortadan kalkar.
 *
 * Aynı dönüşüm veritabanında `public.tr_normalize()` olarak vardır; ikisinin birebir aynı
 * olduğu supabase/tests altında test edilir.
 */
const FROM = 'İIŞĞÜÖÇışğüöçÂâÎîÛû';
const TO = 'iisguocisguocaaiiuu';

export function normalizeTr(input: string): string {
  let out = '';
  for (const ch of input) {
    const i = FROM.indexOf(ch);
    out += i >= 0 ? TO[i] : ch;
  }
  return out.toLowerCase().replace(/\s+/g, ' ').trim();
}
