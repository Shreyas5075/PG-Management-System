'use client';

import dynamic from 'next/dynamic';
import { useState, type ReactElement } from 'react';
import { t } from '@/core/i18n';
import { SkeletonBox } from '@/core/ui';
import type { PropertySort } from '../models/PropertySearch';
import type { PropertySearchViewModelState } from '../viewmodels/usePropertySearchViewModel';
import { PropertyCard } from './PropertyCard';
import { PropertyCardSkeleton } from './PropertyCardSkeleton';
import { SearchFiltersPanel } from './SearchFiltersPanel';

const LazyPropertyMapCanvas = dynamic(
  () => import('./PropertyMapCanvas').then((mod) => mod.PropertyMapCanvas),
  {
    ssr: false,
    loading: () => <SkeletonBox className="h-80 w-full rounded-2xl sm:h-[28rem]" />,
  },
);

const SORT_OPTIONS: PropertySort[] = [
  'relevance',
  'rent_asc',
  'rent_desc',
  'rating_desc',
  'distance',
];

interface PropertySearchViewProps {
  vm: PropertySearchViewModelState;
}

export function PropertySearchView({ vm }: PropertySearchViewProps): ReactElement {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const handleSelectPin = (id: string) => {
    vm.setSelectedPropertyId(id);
    const el = document.getElementById(`property-card-${id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Warm launch hero */}
      <section className="border-primary-border bg-primary text-surface-card mb-6 rounded-3xl border p-6 shadow-sm sm:p-8">
        <div className="max-w-3xl space-y-2">
          <span className="bg-accent text-ink inline-flex items-center rounded-full px-3 py-1 text-xs font-bold">
            {t('brand.cityScope')}
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {t('search.heroTitle')}
          </h1>
          <p className="text-primary-soft text-sm sm:text-base">{t('search.heroSubtitle')}</p>
        </div>
      </section>

      {vm.droppedInvalidParamsNotice ? (
        <div
          role="status"
          className="border-accent-soft bg-accent-soft/70 text-accent-ink mb-4 rounded-xl border px-4 py-2.5 text-sm font-medium"
        >
          {vm.droppedInvalidParamsNotice}
        </div>
      ) : null}

      {/* Mobile controls bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 lg:hidden">
        <button
          type="button"
          aria-expanded={mobileFiltersOpen}
          onClick={() => {
            setMobileFiltersOpen((prev) => !prev);
          }}
          className="border-border bg-surface-card text-ink inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold shadow-sm"
        >
          {t('search.filtersToggle')}
        </button>

        <div className="border-border bg-surface-card inline-flex rounded-xl border p-1">
          <button
            type="button"
            aria-pressed={vm.viewMode === 'list'}
            onClick={() => {
              vm.setViewMode('list');
            }}
            className={`min-h-9 rounded-lg px-3 text-xs font-semibold ${
              vm.viewMode === 'list' ? 'bg-primary text-surface-card' : 'text-ink-body'
            }`}
          >
            {t('search.viewList')}
          </button>
          <button
            type="button"
            aria-pressed={vm.viewMode === 'map'}
            onClick={() => {
              vm.setViewMode('map');
            }}
            className={`min-h-9 rounded-lg px-3 text-xs font-semibold ${
              vm.viewMode === 'map' ? 'bg-primary text-surface-card' : 'text-ink-body'
            }`}
          >
            {t('search.viewMap')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Filters column */}
        <div
          className={`${mobileFiltersOpen ? 'block' : 'hidden'} lg:col-span-4 lg:block xl:col-span-3`}
        >
          <SearchFiltersPanel
            queryText={vm.queryText}
            localityText={vm.localityText}
            filters={vm.filters}
            amenitiesCatalog={vm.amenitiesCatalog}
            onQueryTextChange={vm.setQueryText}
            onLocalityTextChange={vm.setLocalityText}
            onCityChange={vm.setCity}
            onMinRentChange={vm.setMinRent}
            onMaxRentChange={vm.setMaxRent}
            onGenderChange={vm.setGender}
            onToggleRoomType={vm.toggleRoomType}
            onToggleAmenity={vm.toggleAmenity}
            onClearAll={vm.clearAllFilters}
          />
        </div>

        {/* Results + Map column */}
        <div className="space-y-4 lg:col-span-8 xl:col-span-9">
          <div className="border-border bg-surface-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 shadow-sm">
            <p className="text-ink text-sm font-bold" aria-live="polite">
              {vm.isLoadingFirstPage ? t('search.heroSubtitle').slice(0, 0) : vm.resultsCountLabel}
            </p>

            <div className="flex items-center gap-2">
              <label htmlFor="pg-sort-select" className="text-ink-muted text-xs font-semibold">
                {t('search.sortLabel')}
              </label>
              <select
                id="pg-sort-select"
                value={vm.filters.sort ?? 'relevance'}
                onChange={(e) => {
                  vm.setSort(e.target.value as PropertySort);
                }}
                className="border-border bg-surface text-ink focus:border-primary min-h-10 rounded-xl border px-3 text-sm font-medium focus:outline-none"
              >
                {SORT_OPTIONS.map((sortMode) => (
                  <option key={sortMode} value={sortMode}>
                    {t(`search.sortOptions.${sortMode}`)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {vm.isError ? (
            <div
              role="alert"
              className="border-danger-border bg-danger-soft text-danger flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-sm"
            >
              <div>
                <p className="font-bold">{t('search.errorTitle')}</p>
                <p>{vm.errorMessage}</p>
              </div>
              <button
                type="button"
                onClick={vm.retry}
                className="bg-danger text-surface-card min-h-11 rounded-xl px-4 text-sm font-semibold"
              >
                {t('search.errorRetry')}
              </button>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Cards list */}
            <div
              className={`${
                vm.viewMode === 'map' ? 'hidden lg:block' : 'block'
              } space-y-4 xl:col-span-7`}
            >
              {vm.isLoadingFirstPage ? (
                <div className="space-y-4" aria-busy="true">
                  {Array.from({ length: 6 }, (_, index) => (
                    <PropertyCardSkeleton key={index} />
                  ))}
                </div>
              ) : vm.isEmpty ? (
                <div className="border-border bg-surface-card rounded-2xl border p-8 text-center shadow-sm">
                  <h2 className="text-ink text-lg font-bold">{t('search.emptyTitle')}</h2>
                  <p className="text-ink-muted mt-2 text-sm">
                    {vm.mostRestrictiveFilter
                      ? t('search.emptyHint', { filter: vm.mostRestrictiveFilter.label })
                      : t('search.emptyDefaultHint')}
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    {vm.mostRestrictiveFilter ? (
                      <button
                        type="button"
                        onClick={vm.mostRestrictiveFilter.clear}
                        className="bg-primary text-surface-card hover:bg-primary-hover min-h-11 rounded-xl px-5 text-sm font-semibold"
                      >
                        {t('search.clearRestrictiveFilter', {
                          filter: vm.mostRestrictiveFilter.label,
                        })}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={vm.clearAllFilters}
                      className="border-border bg-surface text-ink hover:bg-primary-soft min-h-11 rounded-xl border px-5 text-sm font-semibold"
                    >
                      {t('search.clearAllFilters')}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-4">
                    {vm.items.map((card) => (
                      <PropertyCard
                        key={card.id}
                        card={card}
                        isSelected={vm.selectedPropertyId === card.id}
                        onHighlight={vm.setSelectedPropertyId}
                      />
                    ))}
                  </div>

                  {vm.isLoadingNextPage ? (
                    <div className="space-y-4" aria-busy="true">
                      <PropertyCardSkeleton />
                      <PropertyCardSkeleton />
                    </div>
                  ) : null}

                  {vm.hasMore ? (
                    <div className="flex justify-center pt-2">
                      <button
                        type="button"
                        disabled={vm.isLoadingNextPage}
                        onClick={vm.loadMore}
                        className="border-primary-border bg-primary-soft text-primary hover:bg-primary hover:text-surface-card min-h-11 rounded-xl border px-6 text-sm font-bold disabled:opacity-60"
                      >
                        {vm.isLoadingNextPage ? t('search.loadingMore') : t('search.loadMore')}
                      </button>
                    </div>
                  ) : null}
                </>
              )}
            </div>

            {/* Map view (lazy-loaded only when visible or on xl desktop) */}
            <div
              className={`${
                vm.viewMode === 'map' ? 'block' : 'hidden xl:block'
              } xl:sticky xl:top-24 xl:col-span-5 xl:self-start`}
            >
              <LazyPropertyMapCanvas
                items={vm.items}
                selectedPropertyId={vm.selectedPropertyId}
                isLoading={vm.isLoadingFirstPage}
                onSelectProperty={handleSelectPin}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
