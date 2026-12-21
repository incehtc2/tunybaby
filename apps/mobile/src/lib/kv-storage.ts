/**
 * Cihazda kalıcı anahtar-değer deposu (sepet, favoriler, son bakılanlar, tercihler).
 * Telefonda expo-sqlite/kv-store; web önizlemesinde kv-storage.web.ts (localStorage) kullanılır.
 * Yalnızca kişisel olmayan arayüz durumu tutulur; oturum token'ları ayrı (lib/secure-storage.ts).
 */
export { default } from 'expo-sqlite/kv-store';
