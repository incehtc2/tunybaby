import { addLine, cartCount, removeLine, setLineQty, type CartLine } from '@tuny/domain';
import Storage from 'expo-sqlite/kv-store';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/**
 * Sepet cihazda tutulur (spec §5.7: çevrimdışıyken de görüntülenir; ödemede bağlantı gerekir).
 * Fiyatlar yalnızca gösterim içindir; sunucu her teklifte ve siparişte yeniden hesaplar.
 *
 * `pendingOrder`: ödeme sırasında uygulama kapanırsa sipariş "ödeme bekliyor" kalır; uygulama
 * yeniden açıldığında bu kayıtla durum sorgulanır (spec §5.8).
 * TODO(spec): Giriş yapmış kullanıcı için sunucu sepeti (carts tablosu) ile cihazlar arası eşitleme.
 */
export interface PendingOrder {
  orderId: string;
  orderNo: string;
  /** Misafir siparişlerinde erişim anahtarı (sipariş sahipliğini kanıtlar). */
  accessToken: string | null;
  grandTotal: number;
  installments: number;
}

interface CartState {
  lines: CartLine[];
  couponCode: string | null;
  pendingOrder: PendingOrder | null;
  /** Sepet rozeti animasyonu için artan sayaç (spec §4.1). */
  bump: number;
  add: (line: CartLine, stockLimit: number) => number;
  setQty: (variantId: string, qty: number) => void;
  remove: (variantId: string) => void;
  /** Sunucudan gelen fiyatı sepete işler (kullanıcı onayından sonra). */
  acceptPrices: (prices: Record<string, number>) => void;
  setCoupon: (code: string | null) => void;
  setPendingOrder: (o: PendingOrder | null) => void;
  clearAfterOrder: () => void;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      couponCode: null,
      pendingOrder: null,
      bump: 0,
      add: (line, stockLimit) => {
        const next = addLine(get().lines, line, stockLimit);
        set((s) => ({ lines: next, bump: s.bump + 1 }));
        return next.find((l) => l.variantId === line.variantId)?.qty ?? 0;
      },
      setQty: (variantId, qty) => set((s) => ({ lines: setLineQty(s.lines, variantId, qty) })),
      remove: (variantId) => set((s) => ({ lines: removeLine(s.lines, variantId) })),
      acceptPrices: (prices) =>
        set((s) => ({
          lines: s.lines.map((l) =>
            prices[l.variantId] !== undefined ? { ...l, unitPriceKurus: prices[l.variantId]! } : l,
          ),
        })),
      setCoupon: (couponCode) => set({ couponCode }),
      setPendingOrder: (pendingOrder) => set({ pendingOrder }),
      clearAfterOrder: () => set({ lines: [], couponCode: null, pendingOrder: null }),
    }),
    {
      name: 'tuny.cart',
      storage: createJSONStorage(() => Storage),
      version: 1,
      partialize: (s) => ({
        lines: s.lines,
        couponCode: s.couponCode,
        pendingOrder: s.pendingOrder,
      }),
    },
  ),
);

export const useCartCount = () => useCart((s) => cartCount(s.lines));
