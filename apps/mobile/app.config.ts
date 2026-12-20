import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Ortam ayrımı (spec §3.2): development | staging | production.
 * Değerler .env.local / EAS ortam değişkenlerinden gelir; koda gömülmez (spec §16.7).
 */
type AppEnv = 'development' | 'staging' | 'production';
const APP_ENV = (process.env.EXPO_PUBLIC_APP_ENV ?? 'development') as AppEnv;

const variant = {
  development: { name: 'Tuny Baby (Dev)', bundleSuffix: '.dev' },
  staging: { name: 'Tuny Baby (Staging)', bundleSuffix: '.staging' },
  production: { name: 'Tuny Baby', bundleSuffix: '' },
}[APP_ENV];

// TODO(spec): Bundle kimliği ve Expo hesabı kullanıcıya ait (§1.2). Varsayılan değer geçicidir.
const BUNDLE_ID = `${process.env.APP_BUNDLE_ID ?? 'app.tunybaby.mobile'}${variant.bundleSuffix}`;

// EAS (spec §1.2: Expo hesabı kullanıcınındır). `eas init` sonrası .env.local veya EAS ortamına yazılır.
const EAS_PROJECT_ID = process.env.EAS_PROJECT_ID;
const EXPO_OWNER = process.env.EXPO_OWNER;

/**
 * Yerel yapılandırma renkleri (açılış ekranı, Android ikon zemini). Uygulama koşmadan önce
 * kullanıldıkları için token paketinden okunamaz; packages/tokens lightColors.background ve
 * darkColors.background ile aynı tutulmalıdır.
 */
const NATIVE_BG = { light: '#F7F2EA', dark: '#1A1612' } as const;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: variant.name,
  slug: 'tunybaby',
  ...(EXPO_OWNER ? { owner: EXPO_OWNER } : {}),
  scheme: 'tunybaby',
  version: '0.1.0',
  // Yerel kod değişmeden yayınlanan sürümler aynı çalışma zamanını paylaşır.
  runtimeVersion: { policy: 'appVersion' },
  orientation: 'portrait',
  icon: './assets/icon.png',
  // Açık/koyu tema sistem ayarını izler (spec §5.11)
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: BUNDLE_ID,
    supportsTablet: false,
    usesAppleSignIn: true,
  },
  android: {
    package: BUNDLE_ID,
    adaptiveIcon: {
      backgroundColor: NATIVE_BG.light,
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: { favicon: './assets/favicon.png' },
  plugins: [
    'expo-router',
    'expo-status-bar',
    'expo-secure-store',
    'expo-localization',
    'expo-font',
    // İade talebinde hasar fotoğrafı (spec §5.10). Yalnızca kullanıcı seçtiği fotoğrafı paylaşır.
    [
      'expo-image-picker',
      {
        photosPermission:
          'İade talebine hasarlı ürün fotoğrafı eklemek için fotoğraflarına erişim istiyoruz.',
        cameraPermission:
          'İade talebine hasarlı ürün fotoğrafı çekmek için kameraya erişim istiyoruz.',
      },
    ],
    // Sipariş durumu bildirimleri (spec §10)
    'expo-notifications',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 160,
        backgroundColor: NATIVE_BG.light,
        dark: { backgroundColor: NATIVE_BG.dark },
      },
    ],
  ],
  experiments: { typedRoutes: true },
  extra: {
    appEnv: APP_ENV,
    ...(EAS_PROJECT_ID ? { eas: { projectId: EAS_PROJECT_ID } } : {}),
  },
});
