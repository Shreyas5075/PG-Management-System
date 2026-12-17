'use client';

import Link from 'next/link';
import { useState, type ReactElement } from 'react';
import { t } from '@/core/i18n';

export function SiteHeader(): ReactElement {
  const [authNoticeOpen, setAuthNoticeOpen] = useState(false);

  return (
    <header className="border-border bg-surface-card/95 sticky top-0 z-30 border-b backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2.5 rounded-lg pr-2 text-left"
        >
          <span
            aria-hidden="true"
            className="bg-primary text-surface-card flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold shadow-sm"
          >
            SS
          </span>
          <span className="flex flex-col">
            <span className="text-ink text-sm leading-tight font-bold sm:text-base">
              {t('brand.name')}
            </span>
            <span className="text-accent-ink text-xs font-medium">{t('brand.cityScope')}</span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/#availability"
            className="text-ink hover:bg-primary-soft hover:text-primary inline-flex min-h-11 items-center rounded-xl px-2.5 text-sm font-semibold sm:px-3.5"
          >
            {t('nav.browse')}
          </Link>
          <Link
            href="/#services"
            className="text-ink hover:bg-primary-soft hover:text-primary hidden min-h-11 items-center rounded-xl px-3.5 text-sm font-semibold sm:inline-flex"
          >
            {t('nav.services')}
          </Link>
          <Link
            href="/#rules-reviews"
            className="text-ink hover:bg-primary-soft hover:text-primary hidden min-h-11 items-center rounded-xl px-3.5 text-sm font-semibold md:inline-flex"
          >
            {t('nav.rulesAndReviews')}
          </Link>
          <button
            type="button"
            onClick={() => {
              setAuthNoticeOpen((prev) => !prev);
            }}
            className="border-primary-border bg-primary-soft text-primary hover:bg-primary hover:text-surface-card inline-flex min-h-11 items-center rounded-xl border px-3.5 text-sm font-semibold"
          >
            {t('nav.signIn')}
          </button>
        </nav>
      </div>

      {authNoticeOpen ? (
        <div
          role="status"
          className="border-accent-soft bg-accent-soft/60 text-accent-ink border-t px-4 py-2 text-center text-xs font-medium"
        >
          {t('nav.signInComingSoon')}
        </div>
      ) : null}
    </header>
  );
}
