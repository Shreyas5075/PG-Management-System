'use client';

import type { ReactElement } from 'react';
import { t } from '@/core/i18n';
import { SkeletonBox } from '@/core/ui';
import { usePropertyReviewsViewModel } from '../viewmodels/usePropertyReviewsViewModel';

interface PropertyReviewsSectionProps {
  propertyId: string;
}

export function PropertyReviewsSection({ propertyId }: PropertyReviewsSectionProps): ReactElement {
  const vm = usePropertyReviewsViewModel(propertyId);

  if (vm.isLoading) {
    return (
      <div className="space-y-3" aria-busy="true">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="border-border bg-surface-card space-y-2 rounded-xl border p-4"
          >
            <SkeletonBox className="h-4 w-36" />
            <SkeletonBox className="h-4 w-full" />
            <SkeletonBox className="h-4 w-2/3" />
          </div>
        ))}
      </div>
    );
  }

  if (vm.isError) {
    return (
      <div
        role="alert"
        className="border-danger-border bg-danger-soft text-danger flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-sm"
      >
        <p>{vm.errorMessage}</p>
        <button
          type="button"
          onClick={vm.retry}
          className="bg-danger text-surface-card min-h-10 rounded-lg px-3.5 text-xs font-semibold"
        >
          {t('property.reviews.retry')}
        </button>
      </div>
    );
  }

  if (vm.isEmpty) {
    return (
      <div className="border-border bg-surface-card rounded-xl border p-6 text-center">
        <p className="text-ink font-bold">{t('property.reviews.emptyTitle')}</p>
        <p className="text-ink-muted mt-1 text-sm">{t('property.reviews.emptyBody')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {vm.reviews.map((review) => (
        <article
          key={review.id}
          className="border-border bg-surface-card rounded-xl border p-4 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-ink font-bold">{review.authorDisplayName}</span>
              <span className="bg-primary-soft text-primary rounded-md px-2 py-0.5 text-xs font-semibold">
                {t('property.reviews.verifiedGuest')}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="bg-accent-soft text-accent-ink rounded-md px-2 py-0.5 font-bold">
                ★ {review.ratingText}
              </span>
              <span className="text-ink-muted">{review.dateLabel}</span>
            </div>
          </div>
          {review.comment ? (
            <p className="text-ink-body mt-2 text-sm leading-relaxed">{review.comment}</p>
          ) : null}
        </article>
      ))}
    </div>
  );
}
