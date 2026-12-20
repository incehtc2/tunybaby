# Faz 0 · Ödeme ve Kargo Kararı

Spec §15 Faz 0, ödeme sağlayıcı başvurusu ve kargo anlaşması ister. Proje portfolyo olduğu için (§1.2)
bu adımlar **simülasyon ve sandbox** ile çözülür.

## Ödeme
- Sağlayıcı önerisi: **iyzico sandbox**. Türkçe dokümantasyonu iyi, sandbox kaydı ücretsiz ve hızlı,
  "Checkout Form" sayesinde kart verisi uygulamaya hiç girmez (spec §5.8, §9).
- Mimari: `PaymentProvider` arayüzü (Faz 3) ve iki uygulaması olacak: `SimulatedProvider` (varsayılan, ağ gerektirmeyen demo)
  ve `IyzicoSandboxProvider`. Edge Function hangi sağlayıcıyı kullanacağını ortam değişkeninden okur.
- İlk sürümde yöntem kredi kartı ve taksittir (§18). `payment_method` alanı enum olarak tasarlandı,
  böylece Apple Pay, Google Pay, havale ve kapıda ödeme şema değişikliği olmadan eklenebilir.
- Test kartları ekranda gösterilir (§1.2).
- `TODO(spec):` iyzico ve PayTR arasındaki seçim kesinleşmedi (§0). Arayüz ikisine de uygun.

## Kargo
- Gerçek entegrasyon yok. Simülatör, sipariş durumunu zaman çizelgesi adımlarıyla ilerletir
  (Hazırlanıyor, Kargoya verildi, Dağıtımda, Teslim edildi).
- Firma alanı serbest metindir. Demo veride "Yurtiçi Kargo (Demo)" kullanılır.
- Ücret: 1000 TL ve üzeri ücretsiz, altında 49 TL (§18). Tek kaynak: `packages/domain/src/pricing/shipping.ts`.
  Aynı değerler veritabanında `store_settings` tablosunda da tutulur; panelden değiştirilebilir (§11).
