/* eslint-disable no-undef */
// Testlerde gerçek ağa/Keychain'e gidilmez.
process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test_key_000000';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  selectionAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light' },
}));
jest.mock('expo-sqlite/kv-store', () => {
  const m = new Map();
  return {
    __esModule: true,
    default: {
      getItem: async (k) => m.get(k) ?? null,
      setItem: async (k, v) => void m.set(k, v),
      removeItem: async (k) => void m.delete(k),
    },
  };
});
jest.mock('@react-native-community/netinfo', () =>
  require('@react-native-community/netinfo/jest/netinfo-mock.js'),
);
