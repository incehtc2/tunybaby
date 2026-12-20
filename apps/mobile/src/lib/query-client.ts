import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';

/** Spec §8: ürün verisi 5 dk taze, arka planda yenileme, yeniden deneme. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      retry: 2,
      networkMode: 'offlineFirst',
    },
    mutations: {
      // Ödeme gibi kritik mutasyonlar otomatik tekrar edilmez (idempotency sunucuda, spec §5.8).
      retry: 0,
      networkMode: 'online',
    },
  },
});

// Uygulama ön plana gelince bayat sorgular yenilenir.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (s) => focusManager.setFocused(s === 'active'));
}
