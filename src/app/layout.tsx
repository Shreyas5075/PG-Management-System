import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { t } from '@/core/i18n';
import { SiteHeader } from '@/core/ui';
import { Providers } from './providers';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: t('brand.name'),
    template: `%s | ${t('brand.shortName')}`,
  },
  description: t('brand.tagline'),
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-surface text-ink-body min-h-screen antialiased">
        <a
          href="#main-content"
          className="focus:bg-primary focus:text-surface-card sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-xl focus:px-4 focus:py-2 focus:text-sm focus:font-bold"
        >
          {t('nav.skipToContent')}
        </a>
        <Providers>
          <SiteHeader />
          <main id="main-content">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
