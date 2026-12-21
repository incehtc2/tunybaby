-- =====================================================================
-- Ödeme adımında giriş zorunlu (karar: 2026-12-21, proje sahibi). Misafir alışverişi kapatıldı:
-- ürünler, sepet ve fiyat teklifi girişsiz kullanılır; sipariş açma ve ödeme yalnızca giriş yapmış
-- kullanıcıya açıktır. Spec §5.6'daki "misafir ödeme" bu karar ile kaldırılmıştır.
-- TODO(spec): §5.6 metni güncellenmeli.
--
-- Önceden verilmiş misafir siparişleri için sorgulama, detay, kargo takibi ve iade (erişim anahtarıyla)
-- açık kalır: lookup_guest_order, get_order_detail, get_order_summary, advance_demo_order, request_return.
-- =====================================================================

-- PUBLIC'ten de alınır: fonksiyonlarda varsayılan EXECUTE izni PUBLIC'tedir ve anon oradan da devralır.
-- authenticated'ın ayrı ve açık izni (20261221000200) korunur.
revoke execute on function public.place_order(jsonb, jsonb, uuid, integer, boolean, text, text, integer, boolean, text)
  from public, anon;
revoke execute on function public.simulate_payment(uuid, text, uuid, integer) from public, anon;
grant execute on function public.place_order(jsonb, jsonb, uuid, integer, boolean, text, text, integer, boolean, text)
  to authenticated;
grant execute on function public.simulate_payment(uuid, text, uuid, integer) to authenticated;
