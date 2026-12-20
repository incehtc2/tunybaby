// lucide-react-native CJS derleme klasörü (dist/cjs)
const lucideCjs = require('node:path').dirname(require.resolve('lucide-react-native'));

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  setupFiles: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    // lucide'nin react-native girişi .mjs; Jest için CJS derlemesi kullanılır.
    '^lucide-react-native$': require('node:path').join(lucideCjs, 'lucide-react-native.js'),
    // Tek tek ikon importları (src/components/ui/icons.ts) da CJS derlemesine yönlendirilir.
    '^lucide-react-native/icons/(.*)$': require('node:path').join(lucideCjs, 'icons', '$1.js'),
  },
  // Workspace paketleri TypeScript kaynağı olarak gelir; dönüştürülmeleri gerekir.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|lucide-react-native|standard-navigation|@tuny/.*)',
  ],
};
