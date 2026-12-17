'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { t } from '@/core/i18n';
import { SectionErrorBoundary, SkeletonBox } from '@/core/ui';
import type {
  BranchTabViewModel,
  PropertyDetailViewModel,
  RoomViewModel,
} from '../viewmodels/presenters';
import type { PendingPropertyAction } from '../viewmodels/usePropertyDetailActionsViewModel';
import type { RoomAvailabilityFilter, RoomFilterOption } from '../viewmodels/usePgPortalViewModel';
import { PgRoomAvailabilityBoard } from './PgRoomAvailabilityBoard';
import { PgServicesGrid } from './PgServicesGrid';
import { PropertyGallery } from './PropertyGallery';
import { PropertyReviewsSection } from './PropertyReviewsSection';

const LazyPropertyApproxMap = dynamic(
  () => import('./PropertyApproxMap').then((mod) => mod.PropertyApproxMap),
  {
    ssr: false,
    loading: () => <SkeletonBox className="h-64 w-full rounded-2xl" />,
  },
);

export interface PgPortalViewProps {
  status: 'loading' | 'empty' | 'error' | 'success';
  activeSlug: string;
  branches: BranchTabViewModel[];
  detail: PropertyDetailViewModel | null;
  filteredRooms: RoomViewModel[];
  roomsCountLabel: string;
  roomFilters: RoomFilterOption[];
  hasActiveRoomFilter: boolean;
  isSwitchingBranch: boolean;
  errorMessageKey: string | null;
  selectedImageIndex: number;
  promptAction: PendingPropertyAction | null;
  promptTargetLabel: string | null;
  onSelectBranch: (slug: string) => void;
  onSelectRoomFilter: (filter: RoomAvailabilityFilter) => void;
  onResetRoomFilter: () => void;
  onSelectImage: (index: number) => void;
  onTriggerAction: (action: PendingPropertyAction, targetLabel?: string) => void;
  onDismissPrompt: () => void;
  onRetry: () => void;
}

function PgPortalSkeleton(): ReactElement {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <SkeletonBox className="h-12 w-full rounded-2xl" />
      <SkeletonBox className="h-44 w-full rounded-3xl" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <SkeletonBox className="h-72 w-full rounded-2xl" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SkeletonBox className="h-48 w-full rounded-2xl" />
            <SkeletonBox className="h-48 w-full rounded-2xl" />
          </div>
        </div>
        <div className="lg:col-span-4">
          <SkeletonBox className="h-72 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

export function PgPortalView({
  status,
  activeSlug,
  branches,
  detail,
  filteredRooms,
  roomsCountLabel,
  roomFilters,
  hasActiveRoomFilter,
  isSwitchingBranch,
  errorMessageKey,
  selectedImageIndex,
  promptAction,
  promptTargetLabel,
  onSelectBranch,
  onSelectRoomFilter,
  onResetRoomFilter,
  onSelectImage,
  onTriggerAction,
  onDismissPrompt,
  onRetry,
}: PgPortalViewProps): ReactElement {
  if (status === 'loading') {
    return <PgPortalSkeleton />;
  }

  if (status === 'error') {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="border-danger-border bg-danger-soft space-y-3 rounded-2xl border p-6 text-center">
          <h1 className="text-danger text-lg font-bold">{t('portal.branchErrorTitle')}</h1>
          <p className="text-ink-body text-sm">
            {errorMessageKey ? t(errorMessageKey) : t('errors.unknown')}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="bg-primary text-surface-card hover:bg-primary-hover min-h-11 rounded-xl px-5 text-sm font-bold"
          >
            {t('portal.branchErrorRetry')}
          </button>
        </div>
      </div>
    );
  }

  if (status === 'empty' || !detail) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="border-border bg-surface-card space-y-3 rounded-2xl border p-8 text-center shadow-sm">
          <h1 className="text-ink text-xl font-bold">{t('property.notFoundTitle')}</h1>
          <p className="text-ink-muted text-sm">{t('property.notFoundDescription')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-8">
      {/* Shree Swami Samarth Krupa PG Wing Switcher */}
      {branches.length > 1 ? (
        <section
          aria-label={t('portal.wingsHeading')}
          className="border-border bg-surface-card rounded-2xl border p-3 shadow-sm"
        >
          <p className="text-ink-muted mb-2 px-1 text-xs font-semibold tracking-wide uppercase">
            {t('portal.wingSwitchTitle')}
          </p>
          <div className="flex flex-wrap gap-2">
            {branches.map((branch) => {
              const isSelected = branch.slug === activeSlug;
              return (
                <button
                  key={branch.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    onSelectBranch(branch.slug);
                  }}
                  className={
                    isSelected
                      ? 'bg-primary text-surface-card flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-left text-xs font-bold shadow-sm sm:text-sm'
                      : 'border-border bg-surface text-ink hover:border-primary hover:bg-primary-soft flex min-h-11 items-center gap-2 rounded-xl border px-4 py-2 text-left text-xs font-semibold sm:text-sm'
                  }
                >
                  <span>{branch.branchLabel}</span>
                  <span
                    className={
                      isSelected
                        ? 'bg-surface-card/20 text-surface-card rounded-full px-2 py-0.5 text-[11px] font-bold'
                        : branch.hasAvailableBeds
                          ? 'bg-bed-free-soft text-bed-free rounded-full px-2 py-0.5 text-[11px] font-bold'
                          : 'bg-surface-muted text-ink-muted rounded-full px-2 py-0.5 text-[11px] font-semibold'
                    }
                  >
                    {branch.bedAvailabilityLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Hero banner dedicated to Shree Swami Samarth Krupa PG */}
      <section
        aria-busy={isSwitchingBranch}
        className="border-primary-border bg-primary-soft/60 space-y-5 rounded-3xl border p-6 sm:p-8"
      >
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {detail.isFlagship ? (
                <span className="bg-accent-soft text-accent-ink rounded-full px-3 py-1 text-xs font-bold">
                  {t('portal.flagshipBadge')}
                </span>
              ) : null}
              <span className="bg-primary text-surface-card rounded-full px-3 py-1 text-xs font-bold">
                {detail.genderLabel}
              </span>
              <span
                className={
                  detail.hasAvailableBeds
                    ? 'border-bed-free-border bg-bed-free-soft text-bed-free rounded-full border px-3 py-1 text-xs font-bold'
                    : 'bg-surface-muted text-ink-muted rounded-full px-3 py-1 text-xs font-semibold'
                }
              >
                {t('portal.liveAvailabilityPill')}: {detail.totalBedsSummaryLabel}
              </span>
              {detail.isRated ? (
                <span className="border-border bg-surface-card text-accent-ink inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold">
                  <span aria-hidden="true">★</span>
                  <span>{detail.ratingText}</span>
                  {detail.reviewCountLabel ? (
                    <span className="text-ink-muted font-medium">{detail.reviewCountLabel}</span>
                  ) : null}
                </span>
              ) : (
                <span className="border-border bg-surface-card text-ink-muted rounded-full border px-3 py-1 text-xs font-medium">
                  {detail.ratingText}
                </span>
              )}
            </div>

            <h1 className="text-ink text-2xl font-extrabold tracking-tight sm:text-4xl">
              {detail.title}
            </h1>
            <p className="text-ink-body max-w-3xl text-sm leading-relaxed sm:text-base">
              {detail.description}
            </p>
            <p className="text-ink-muted text-xs font-semibold sm:text-sm">
              {detail.fullAddress} · {detail.pincode}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:shrink-0">
            <div className="border-border bg-surface-card rounded-2xl border p-3.5 text-center shadow-sm">
              <p className="text-ink-muted text-[11px] font-semibold">
                {t('portal.freeBedsCardLabel')}
              </p>
              <p
                className={
                  detail.hasAvailableBeds
                    ? 'text-bed-free mt-1 text-xl font-extrabold sm:text-2xl'
                    : 'text-ink-muted mt-1 text-xl font-extrabold sm:text-2xl'
                }
              >
                {detail.availableBeds}
              </p>
            </div>
            <div className="border-border bg-surface-card rounded-2xl border p-3.5 text-center shadow-sm">
              <p className="text-ink-muted text-[11px] font-semibold">
                {t('portal.totalBedsCardLabel')}
              </p>
              <p className="text-ink mt-1 text-xl font-extrabold sm:text-2xl">{detail.totalBeds}</p>
            </div>
            <div className="border-border bg-surface-card rounded-2xl border p-3.5 text-center shadow-sm">
              <p className="text-ink-muted text-[11px] font-semibold">
                {t('portal.startingRentCardLabel')}
              </p>
              <p className="text-primary mt-1 text-lg font-extrabold sm:text-xl">
                {detail.startingRentFormatted}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Main content */}
        <div className="space-y-10 lg:col-span-8">
          <PgRoomAvailabilityBoard
            rooms={filteredRooms}
            roomsCountLabel={roomsCountLabel}
            roomFilters={roomFilters}
            hasActiveRoomFilter={hasActiveRoomFilter}
            onSelectFilter={onSelectRoomFilter}
            onResetFilter={onResetRoomFilter}
            onRequestRoomBed={(label) => {
              onTriggerAction('book', label);
            }}
          />

          <PgServicesGrid services={detail.services} landmarks={detail.nearbyLandmarks} />

          <section aria-labelledby="gallery-heading" className="space-y-4">
            <h2 id="gallery-heading" className="text-ink text-xl font-bold">
              {t('property.sections.gallery')}
            </h2>
            <PropertyGallery
              images={detail.images}
              hasImages={detail.hasImages}
              selectedIndex={selectedImageIndex}
              onSelectIndex={onSelectImage}
            />
          </section>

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

          <div id="rules-reviews" className="space-y-10">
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
        </div>

        {/* Sticky sidebar */}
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
                    onTriggerAction('book', detail.branchLabel);
                  }}
                  className="bg-primary text-surface-card hover:bg-primary-hover min-h-12 w-full rounded-xl px-4 text-sm font-bold shadow-sm"
                >
                  {t('property.actions.requestBooking')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onTriggerAction('enquire', detail.branchLabel);
                  }}
                  className="border-primary-border bg-primary-soft text-primary hover:bg-primary hover:text-surface-card min-h-11 w-full rounded-xl border px-4 text-sm font-bold"
                >
                  {t('property.actions.enquire')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onTriggerAction('shortlist', detail.branchLabel);
                  }}
                  className="border-border bg-surface text-ink hover:border-accent hover:bg-accent-soft min-h-11 w-full rounded-xl border px-4 text-sm font-semibold"
                >
                  {t('property.actions.shortlist')}
                </button>
              </div>

              <div className="border-border border-t pt-3">
                <Link
                  href={`/pg/${detail.slug}`}
                  className="text-primary block text-center text-xs font-semibold hover:underline"
                >
                  Direct wing page (/pg/{detail.slug})
                </Link>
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

      {/* Sign-in prompt modal */}
      {promptAction ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="signin-prompt-title"
          className="bg-ink/50 fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div className="border-border bg-surface-card w-full max-w-md space-y-4 rounded-2xl border p-6 shadow-xl">
            <div className="space-y-1">
              {promptTargetLabel ? (
                <p className="text-accent-ink text-xs font-bold">{promptTargetLabel}</p>
              ) : null}
              <h2 id="signin-prompt-title" className="text-ink text-lg font-bold">
                {t('property.actions.signInRequiredTitle')}
              </h2>
            </div>
            <p className="text-ink-body text-sm">{t('property.actions.signInRequiredBody')}</p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onDismissPrompt}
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
