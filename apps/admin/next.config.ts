import type { NextConfig } from 'next';

const config: NextConfig = {
  // Paylaşılan paketler TypeScript kaynağı olarak gelir (derleme adımı yok).
  transpilePackages: ['@tuny/domain', '@tuny/tokens'],
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'same-origin' },
          // Panel arama motorlarına kapalıdır.
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
    ];
  },
};

export default config;
