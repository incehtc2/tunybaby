import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV !== 'production';

/** Supabase kökeni (REST, Auth, Storage ve Realtime). Yoksa yalnızca kendi kökene izin verilir. */
function supabaseOrigin(): string {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').origin;
  } catch {
    return '';
  }
}

/**
 * İçerik güvenlik politikası (spec §9). Next.js hidrasyon betikleri satır içi olduğundan
 * script-src 'unsafe-inline' gerekir; nonce tabanlı sıkı politika yayın sonrası iyileştirmedir.
 * Asıl kazanım: başka sitede çerçevelenme, harici betik/bağlantı ve form yönlendirmesi kapalı.
 */
function contentSecurityPolicy(): string {
  const sb = supabaseOrigin();
  const sbWs = sb.replace(/^https:/, 'wss:');
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    // Demo görselleri GitHub'daki herkese açık depodan sunulur (supabase/scripts/demo-images-lib.ts).
    `img-src 'self' data: blob: https://raw.githubusercontent.com ${sb}`.trim(),
    "font-src 'self'",
    `connect-src 'self' ${sb} ${sbWs}`.trim(),
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; ');
}

const config: NextConfig = {
  // Paylaşılan paketler TypeScript kaynağı olarak gelir (derleme adımı yok).
  transpilePackages: ['@tuny/domain', '@tuny/tokens'],
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: contentSecurityPolicy() },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'same-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=()',
          },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
          // Panel arama motorlarına kapalıdır.
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
    ];
  },
};

export default config;
