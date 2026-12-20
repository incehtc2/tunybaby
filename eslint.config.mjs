// @ts-check
import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.expo/**',
      '**/coverage/**',
      'apps/mobile/expo-env.d.ts',
      '**/.next/**',
      'apps/admin/next-env.d.ts',
      'supabase/functions/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.node } },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': 'error',
      // Spec §16.7: kişisel veri loglanmaz. console yalnızca bilinçli olarak (eslint-disable ile) kullanılır.
      'no-console': 'error',
    },
  },
  {
    files: ['apps/mobile/src/**/*.{ts,tsx}'],
    // Test fikstürleri ürün verisi (renk hex) içerir; kural bileşenler içindir.
    ignores: ['**/*.test.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // Spec §16.4: renk değerleri yalnızca token'lardan gelir. Bileşende ham hex yasak.
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/]',
          message: 'Ham hex renk yasak (spec §16.4). theme.colors.* token kullanın.',
        },
        {
          selector: 'Literal[value=/^rgba?\\(/]',
          message: 'Ham rgb/rgba renk yasak (spec §16.4). theme.colors.* token kullanın.',
        },
      ],
      // Spec §8 paket boyutu: kök import tüm Lucide kütüphanesini (5.000+ ikon) pakete ekler.
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'lucide-react-native',
              message:
                "İkonları '@/components/ui/icons' üzerinden içe aktarın (node scripts/gen-icons.mjs).",
              allowTypeImports: true,
            },
          ],
        },
      ],
    },
  },
  {
    // Üretilen ikon modülü, ikonları dosya dosya içe aktarır; kök yalnızca tip için kullanılır.
    files: ['apps/mobile/src/components/ui/icons.ts'],
    rules: { '@typescript-eslint/no-restricted-imports': 'off' },
  },
  {
    // Yönetim paneli (Next.js): tarayıcı + sunucu kodu, React hook kuralları, ham renk yasağı.
    files: ['apps/admin/src/**/*.{ts,tsx}'],
    ignores: ['**/*.test.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/]',
          message:
            'Ham hex renk yasak (spec §16.4). Tema değişkenlerini (Tailwind token sınıfları) kullanın.',
        },
      ],
    },
  },
);
