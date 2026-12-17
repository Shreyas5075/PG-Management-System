'use client';

import type { ReactElement } from 'react';
import { t } from '@/core/i18n';
import type { GenderPolicy, RoomType } from '../models/Property';
import type { PropertySearchFilters } from '../models/PropertySearch';

interface SearchFiltersPanelProps {
  queryText: string;
  localityText: string;
  filters: PropertySearchFilters;
  amenitiesCatalog: { code: string; label: string }[];
  onQueryTextChange: (value: string) => void;
  onLocalityTextChange: (value: string) => void;
  onCityChange: (city: string | undefined) => void;
  onMinRentChange: (value: string) => void;
  onMaxRentChange: (value: string) => void;
  onGenderChange: (gender: GenderPolicy | undefined) => void;
  onToggleRoomType: (roomType: RoomType) => void;
  onToggleAmenity: (code: string) => void;
  onClearAll: () => void;
}

const CITY_OPTIONS: (string | undefined)[] = [undefined, 'Pune', 'Mumbai'];
const GENDER_OPTIONS: { value: GenderPolicy | undefined; labelKey: string }[] = [
  { value: undefined, labelKey: 'search.allGenders' },
  { value: 'male', labelKey: 'property.gender.male' },
  { value: 'female', labelKey: 'property.gender.female' },
  { value: 'coed', labelKey: 'property.gender.coed' },
];
const ROOM_TYPE_OPTIONS: RoomType[] = ['single', 'double', 'triple', 'shared'];

export function SearchFiltersPanel({
  queryText,
  localityText,
  filters,
  amenitiesCatalog,
  onQueryTextChange,
  onLocalityTextChange,
  onCityChange,
  onMinRentChange,
  onMaxRentChange,
  onGenderChange,
  onToggleRoomType,
  onToggleAmenity,
  onClearAll,
}: SearchFiltersPanelProps): ReactElement {
  const hasActiveFilters =
    Boolean(filters.query) ||
    Boolean(filters.city) ||
    Boolean(filters.locality) ||
    filters.minRent !== undefined ||
    filters.maxRent !== undefined ||
    filters.gender !== undefined ||
    (filters.roomTypes?.length ?? 0) > 0 ||
    (filters.amenities?.length ?? 0) > 0;

  return (
    <aside
      aria-label={t('search.filtersHeading')}
      className="border-border bg-surface-card space-y-5 rounded-2xl border p-4 shadow-sm sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-ink text-base font-bold">{t('search.filtersHeading')}</h2>
        {hasActiveFilters ? (
          <button
            type="button"
            onClick={onClearAll}
            className="text-primary hover:bg-primary-soft min-h-9 rounded-lg px-2.5 text-xs font-semibold"
          >
            {t('search.clearAllFilters')}
          </button>
        ) : null}
      </div>

      {/* Text search */}
      <div className="space-y-1.5">
        <label htmlFor="pg-search-query" className="text-ink-body block text-xs font-semibold">
          {t('search.searchLabel')}
        </label>
        <input
          id="pg-search-query"
          type="search"
          value={queryText}
          onChange={(e) => {
            onQueryTextChange(e.target.value);
          }}
          placeholder={t('search.searchPlaceholder')}
          className="border-border bg-surface text-ink placeholder:text-ink-muted focus:border-primary min-h-11 w-full rounded-xl border px-3.5 text-sm focus:outline-none"
        />
      </div>

      {/* City quick pills */}
      <fieldset className="space-y-2">
        <legend className="text-ink-body text-xs font-semibold">{t('search.cityLabel')}</legend>
        <div className="grid grid-cols-3 gap-2">
          {CITY_OPTIONS.map((city) => {
            const active = filters.city === city;
            const label = city ?? t('search.allCities');
            return (
              <button
                key={label}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  onCityChange(city);
                }}
                className={`min-h-11 rounded-xl border px-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-primary bg-primary text-surface-card'
                    : 'border-border bg-surface text-ink-body hover:border-primary-border hover:bg-primary-soft'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Locality */}
      <div className="space-y-1.5">
        <label htmlFor="pg-search-locality" className="text-ink-body block text-xs font-semibold">
          {t('search.localityLabel')}
        </label>
        <input
          id="pg-search-locality"
          type="text"
          value={localityText}
          onChange={(e) => {
            onLocalityTextChange(e.target.value);
          }}
          placeholder={t('search.localityPlaceholder')}
          className="border-border bg-surface text-ink placeholder:text-ink-muted focus:border-primary min-h-11 w-full rounded-xl border px-3.5 text-sm focus:outline-none"
        />
      </div>

      {/* Gender policy */}
      <fieldset className="space-y-2">
        <legend className="text-ink-body text-xs font-semibold">{t('search.genderLabel')}</legend>
        <div className="grid grid-cols-2 gap-2">
          {GENDER_OPTIONS.map((option) => {
            const active = filters.gender === option.value;
            return (
              <button
                key={option.labelKey}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  onGenderChange(option.value);
                }}
                className={`min-h-11 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-primary bg-primary text-surface-card'
                    : 'border-border bg-surface text-ink-body hover:border-primary-border hover:bg-primary-soft'
                }`}
              >
                {t(option.labelKey)}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Rent range */}
      <fieldset className="space-y-2">
        <legend className="text-ink-body text-xs font-semibold">
          {t('search.rentRangeLabel')}
        </legend>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="pg-min-rent" className="sr-only">
              {t('search.minRentLabel')}
            </label>
            <input
              id="pg-min-rent"
              type="number"
              min={0}
              step={500}
              inputMode="numeric"
              value={filters.minRent ?? ''}
              onChange={(e) => {
                onMinRentChange(e.target.value);
              }}
              placeholder={t('search.minRentPlaceholder')}
              className="border-border bg-surface text-ink placeholder:text-ink-muted focus:border-primary min-h-11 w-full rounded-xl border px-3 text-sm focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="pg-max-rent" className="sr-only">
              {t('search.maxRentLabel')}
            </label>
            <input
              id="pg-max-rent"
              type="number"
              min={0}
              step={500}
              inputMode="numeric"
              value={filters.maxRent ?? ''}
              onChange={(e) => {
                onMaxRentChange(e.target.value);
              }}
              placeholder={t('search.maxRentPlaceholder')}
              className="border-border bg-surface text-ink placeholder:text-ink-muted focus:border-primary min-h-11 w-full rounded-xl border px-3 text-sm focus:outline-none"
            />
          </div>
        </div>
      </fieldset>

      {/* Room types */}
      <fieldset className="space-y-2">
        <legend className="text-ink-body text-xs font-semibold">
          {t('search.roomTypesLabel')}
        </legend>
        <div className="flex flex-wrap gap-2">
          {ROOM_TYPE_OPTIONS.map((roomType) => {
            const active = filters.roomTypes?.includes(roomType) ?? false;
            return (
              <button
                key={roomType}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  onToggleRoomType(roomType);
                }}
                className={`min-h-10 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-accent bg-accent-soft text-accent-ink'
                    : 'border-border bg-surface text-ink-body hover:border-primary-border'
                }`}
              >
                {t(`property.roomTypes.${roomType}`)}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Amenities */}
      {amenitiesCatalog.length > 0 ? (
        <fieldset className="space-y-2">
          <legend className="text-ink-body text-xs font-semibold">
            {t('search.amenitiesLabel')}
          </legend>
          <div className="flex flex-wrap gap-2">
            {amenitiesCatalog.map((amenity) => {
              const active = filters.amenities?.includes(amenity.code) ?? false;
              return (
                <button
                  key={amenity.code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    onToggleAmenity(amenity.code);
                  }}
                  className={`min-h-10 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-primary bg-primary-soft text-primary'
                      : 'border-border bg-surface text-ink-body hover:border-primary-border'
                  }`}
                >
                  {amenity.label}
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : null}
    </aside>
  );
}
