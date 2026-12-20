import NetInfo from '@react-native-community/netinfo';
import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

/**
 * Çevrimdışı davranış (spec §5, §8). TanStack Query ağ durumunu buradan öğrenir:
 * çevrimdışıyken sorgular duraklar, bağlantı gelince kaldığı yerden devam eder.
 */
onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => {
    // isInternetReachable başlangıçta null olabilir; null "bilinmiyor" sayılır, çevrimdışı değil.
    setOnline(state?.isConnected !== false && state?.isInternetReachable !== false);
  }),
);

export function useIsOnline(): boolean {
  return useSyncExternalStore(
    (cb) => onlineManager.subscribe(cb),
    () => onlineManager.isOnline(),
    () => true,
  );
}
