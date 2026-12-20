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
    },
  },
);
