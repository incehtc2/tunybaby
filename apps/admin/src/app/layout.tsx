import type { Metadata } from 'next';
import { Cormorant_Garamond, Montserrat } from 'next/font/google';
import type { ReactNode } from 'react';
import { t } from '@/i18n';
import { themeCss } from '@/lib/theme';
import './globals.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin', 'latin-ext'],
  weight: ['600'],
  variable: '--font-cormorant',
});
const montserrat = Montserrat({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '600'],
  variable: '--font-montserrat',
});

export const metadata: Metadata = {
  title: { default: t('app.subtitle'), template: `%s · ${t('app.name')}` },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr" className={`${cormorant.variable} ${montserrat.variable}`}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeCss }} />
      </head>
      {/* Tarayıcı eklentileri (ör. ColorZilla) body'ye özellik ekler; yalnızca bu etiketin özniteliklerindeki
          farkı yok sayar, içerikteki gerçek uyumsuzluklar yine raporlanır. */}
      <body suppressHydrationWarning className="min-h-dvh bg-background text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
