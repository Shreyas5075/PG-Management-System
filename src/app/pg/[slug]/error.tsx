'use client';

import Link from 'next/link';
import type { ReactElement } from 'react';
import { t } from '@/core/i18n';

interface PropertyErrorProps {
  reset: () => void;
}

export default function PropertyDetailError({ reset }: PropertyErrorProps): ReactElement {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <div
        role="alert"
        className="border-danger-border bg-surface-card space-y-4 rounded-3xl border p-8 shadow-sm"
      >
        <h1 className="text-ink text-xl font-extrabold">{t('search.errorTitle')}</h1>
        <p className="text-ink-muted text-sm">{t('errors.UNKNOWN')}</p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={reset}
            className="bg-primary text-surface-card hover:bg-primary-hover min-h-11 rounded-xl px-5 text-sm font-bold"
          >
            {t('search.errorRetry')}
          </button>
          <Link
            href="/"
            className="border-border bg-surface text-ink hover:bg-primary-soft inline-flex min-h-11 items-center rounded-xl border px-5 text-sm font-semibold"
          >
            {t('property.notFoundCta')}
          </Link>
        </div>
      </div>
    </div>
  );
}
