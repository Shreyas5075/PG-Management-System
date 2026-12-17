import Link from 'next/link';
import type { ReactElement } from 'react';
import { t } from '@/core/i18n';

export default function PropertyNotFound(): ReactElement {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <div className="border-border bg-surface-card space-y-4 rounded-3xl border p-8 shadow-sm">
        <p className="text-accent text-sm font-bold tracking-wider uppercase">404</p>
        <h1 className="text-ink text-2xl font-extrabold">{t('property.notFoundTitle')}</h1>
        <p className="text-ink-muted text-sm">{t('property.notFoundDescription')}</p>
        <div className="pt-2">
          <Link
            href="/"
            className="bg-primary text-surface-card hover:bg-primary-hover inline-flex min-h-11 items-center rounded-xl px-6 text-sm font-bold"
          >
            {t('property.notFoundCta')}
          </Link>
        </div>
      </div>
    </div>
  );
}
