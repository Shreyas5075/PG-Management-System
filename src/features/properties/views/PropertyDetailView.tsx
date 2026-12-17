'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { t } from '@/core/i18n';
import { BedAvailabilityPips, SectionErrorBoundary, SkeletonBox } from '@/core/ui';
import type { PropertyDetailViewModel } from '../viewmodels/presenters';
import { usePropertyDetailActionsViewModel } from '../viewmodels/usePropertyDetailActionsViewModel';
import { PropertyGallery } from './PropertyGallery';
import { PropertyReviewsSection } from './PropertyReviewsSection';

const LazyPropertyApproxMap = dynamic(
  () => import('./PropertyApproxMap').then((mod) => mod.PropertyApproxMap),
  {
    ssr: false,
    loading: () => <SkeletonBox className="h-64 w-full rounded-2xl" />,
  },
);

interface PropertyDetailViewProps {
  detail: PropertyDetailViewModel;
}

export function PropertyDetailView({ detail }: PropertyDetailViewProps): ReactElement {
  const actions = usePropertyDetailActionsViewModel();

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-4">
        <Link
          href="/"
          className="text-primary hover:bg-primary-soft inline-flex min-h-10 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold"
        >
          <span aria-hidden="true">←</span>
          <span>{t('property.backToBrowse')}</span>
        </Link>
      </div>

      {/* Header summary */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-primary-soft text-primary rounded-full px-3 py-1 text-xs font-bold">
              {detail.genderLabel}
            </span>
            {detail.isRated ? (
              <span className="bg-accent-soft text-accent-ink inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold">
                <span aria-hidden="true">★</span>
                <span>{detail.ratingText}</span>
                {detail.reviewCountLabel ? (
                  <span className="text-ink-muted font-medium">{detail.reviewCountLabel}</span>
                ) : null}
              </span>
            ) : (
              <span className="bg-surface-muted text-ink-muted rounded-full px-3 py-1 text-xs font-medium">
                {detail.ratingText}
              </span>
            )}
          </div>
          <h1 className="text-ink text-2xl font-extrabold tracking-tight sm:text-3xl">
            {detail.title}
          </h1>
          <p className="text-ink-muted text-sm">{detail.fullAddress}</p>
        </div>

        <div className="border-border bg-surface-card rounded-2xl border px-4 py-3 text-left shadow-sm sm:text-right">
          <p className="text-ink-muted text-xs font-medium">{detail.totalBedsSummaryLabel}</p>
          <p className="text-primary text-xl font-extrabold">
            {detail.fromRentLabel}{' '}
            <span className="text-ink-muted text-xs font-medium">{t('property.perMonth')}</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Main content column */}
        <div className="space-y-8 lg:col-span-8">
          <PropertyGallery
            images={detail.images}
            hasImages={detail.hasImages}
            selectedIndex={actions.selectedImageIndex}
            onSelectIndex={actions.selectImage}
          />

          <section className="border-border bg-surface-card rounded-2xl border p-5 shadow-sm">
            <p className="text-ink-body text-sm leading-relaxed sm:text-base">
              {detail.description}
            </p>
          </section>

          {/* Rooms & rent breakdown */}
          <section aria-labelledby="rooms-heading" className="space-y-4">
            <h2 id="rooms-heading" className="text-ink text-xl font-bold">
              {t('property.sections.rooms')}
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {detail.rooms.map((room) => (
                <article
                  key={room.id}
                  className="border-border bg-surface-card flex flex-col justify-between gap-4 rounded-2xl border p-5 shadow-sm"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-ink text-base font-bold">{room.roomTypeLabel}</h3>
                      <p className="text-primary text-lg font-extrabold">
                        {room.monthlyRentFormatted}
                        <span className="text-ink-muted text-xs font-normal">
                          {t('property.perMonth')}
                        </span>
                      </p>
                    </div>
                    <p className="text-ink-muted text-xs font-medium">
                      {t('property.roomDeposit', { amount: room.depositFormatted })} ·{' '}
                      {room.floorLabel}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <span className="border-border bg-surface text-ink-body rounded-md border px-2 py-0.5 text-xs font-medium">
                        {room.acLabel}
                      </span>
                      <span className="border-border bg-surface text-ink-body rounded-md border px-2 py-0.5 text-xs font-medium">
                        {room.bathLabel}
                      </span>
                    </div>
                  </div>

                  <div className="border-border border-t pt-3">
                    <BedAvailabilityPips
                      pips={room.bedPips}
                      label={room.bedAvailabilityLabel}
                      hasAvailableBeds={room.hasAvailableBeds}
                    />
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Amenities */}
          <section aria-labelledby="amenities-heading" className="space-y-4">
            <h2 id="amenities-heading" className="text-ink text-xl font-bold">
              {t('property.sections.amenities')}
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {detail.amenities.map((amenity) => (
                <div
                  key={amenity.code}
                  className="border-border bg-surface-card text-ink flex items-center gap-2 rounded-xl border px-3.5 py-3 text-sm font-medium"
                >
                  <span aria-hidden="true" className="bg-accent h-2 w-2 rounded-full" />
                  <span>{amenity.label}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Rules */}
          <section aria-labelledby="rules-heading" className="space-y-4">
            <h2 id="rules-heading" className="text-ink text-xl font-bold">
              {t('property.sections.rules')}
            </h2>
            <dl className="border-border bg-surface-card grid grid-cols-1 gap-3 rounded-2xl border p-5 shadow-sm sm:grid-cols-2">
              {detail.rules.map((rule) => (
                <div
                  key={rule.key}
                  className="border-border flex flex-col gap-0.5 border-b pb-2.5 last:border-b-0 sm:border-b-0 sm:pb-0"
                >
                  <dt className="text-ink-muted text-xs font-semibold">{rule.label}</dt>
                  <dd className="text-ink text-sm font-bold">{rule.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Approximate neighbourhood map */}
          <section aria-labelledby="map-heading" className="space-y-4">
            <h2 id="map-heading" className="text-ink text-xl font-bold">
              {t('property.sections.location')}
            </h2>
            <SectionErrorBoundary
              fallback={
                <div className="border-border bg-surface-card text-ink-muted rounded-2xl border p-5 text-sm">
                  <p className="text-ink font-semibold">{t('property.mapUnavailable')}</p>
                  <p className="mt-1">{detail.fullAddress}</p>
                </div>
              }
            >
              <LazyPropertyApproxMap
                locality={detail.locality}
                city={detail.city}
                pincode={detail.pincode}
              />
            </SectionErrorBoundary>
          </section>

          {/* Reviews */}
          <section aria-labelledby="reviews-heading" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="reviews-heading" className="text-ink text-xl font-bold">
                {t('property.sections.reviews')}
              </h2>
              <span className="text-ink-muted text-sm font-semibold">
                {detail.isRated
                  ? `${detail.ratingText} ${detail.reviewCountLabel ?? ''}`
                  : detail.ratingText}
              </span>
            </div>
            <SectionErrorBoundary
              fallback={
                <div className="border-danger-border bg-danger-soft text-danger rounded-xl border p-4 text-sm">
                  {t('property.reviews.errorBody')}
                </div>
              }
            >
              <PropertyReviewsSection propertyId={detail.id} />
            </SectionErrorBoundary>
          </section>
        </div>

        {/* Sticky action + Owner card sidebar (phone never exposed) */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="sticky top-24 space-y-4">
            <div className="border-border bg-surface-card space-y-3 rounded-2xl border p-5 shadow-sm">
              <p className="text-ink-muted text-sm font-medium">{detail.totalBedsSummaryLabel}</p>
              <p className="text-primary text-2xl font-extrabold">
                {detail.fromRentLabel}{' '}
                <span className="text-ink-muted text-xs font-medium">{t('property.perMonth')}</span>
              </p>

              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    actions.triggerAction('book');
                  }}
                  className="bg-primary text-surface-card hover:bg-primary-hover min-h-12 w-full rounded-xl px-4 text-sm font-bold shadow-sm"
                >
                  {t('property.actions.requestBooking')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    actions.triggerAction('enquire');
                  }}
                  className="border-primary-border bg-primary-soft text-primary hover:bg-primary hover:text-surface-card min-h-11 w-full rounded-xl border px-4 text-sm font-bold"
                >
                  {t('property.actions.enquire')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    actions.triggerAction('shortlist');
                  }}
                  className="border-border bg-surface text-ink hover:border-accent hover:bg-accent-soft min-h-11 w-full rounded-xl border px-4 text-sm font-semibold"
                >
                  {t('property.actions.shortlist')}
                </button>
              </div>
            </div>

            <div className="border-border bg-surface-card space-y-2.5 rounded-2xl border p-5 shadow-sm">
              <p className="text-ink-muted text-xs font-semibold tracking-wide uppercase">
                {t('property.sections.owner')}
              </p>
              <div className="flex items-center justify-between gap-2">
                <p className="text-ink text-base font-bold">{detail.ownerCard.fullName}</p>
                <span
                  className={
                    detail.ownerCard.isVerified
                      ? 'bg-primary-soft text-primary rounded-full px-2.5 py-1 text-xs font-semibold'
                      : 'bg-accent-soft text-accent-ink rounded-full px-2.5 py-1 text-xs font-semibold'
                  }
                >
                  {detail.ownerCard.verificationBadgeLabel}
                </span>
              </div>
              <p className="text-ink-body text-xs font-medium">
                {detail.ownerCard.responseTimeLabel}
              </p>
              <p className="bg-surface text-ink-muted rounded-xl p-3 text-xs">
                {detail.ownerCard.contactPrivacyNote}
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Sign-in prompt modal for signed-out visitors (Doc 03) */}
      {actions.promptAction ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="signin-prompt-title"
          className="bg-ink/50 fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div className="border-border bg-surface-card w-full max-w-md space-y-4 rounded-2xl border p-6 shadow-xl">
            <h2 id="signin-prompt-title" className="text-ink text-lg font-bold">
              {t('property.actions.signInRequiredTitle')}
            </h2>
            <p className="text-ink-body text-sm">{t('property.actions.signInRequiredBody')}</p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={actions.dismissPrompt}
                className="bg-primary text-surface-card hover:bg-primary-hover min-h-11 rounded-xl px-5 text-sm font-bold"
              >
                {t('property.actions.closeDialog')}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
