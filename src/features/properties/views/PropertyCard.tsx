'use client';

import Link from 'next/link';
import { useState, type ReactElement } from 'react';
import { t } from '@/core/i18n';
import { BedAvailabilityPips } from '@/core/ui';
import type { PropertyCardViewModel } from '../viewmodels/presenters';

interface PropertyCardProps {
  card: PropertyCardViewModel;
  isSelected?: boolean;
  onHighlight?: (id: string | null) => void;
}

export function PropertyCard({
  card,
  isSelected = false,
  onHighlight,
}: PropertyCardProps): ReactElement {
  const [imageFailed, setImageFailed] = useState(false);
  const imageSrc =
    !imageFailed && card.coverImageUrl ? card.coverImageUrl : '/images/pgs/placeholder-pg.svg';

  return (
    <article
      id={`property-card-${card.id}`}
      onMouseEnter={() => {
        onHighlight?.(card.id);
      }}
      onMouseLeave={() => {
        onHighlight?.(null);
      }}
      className={`group bg-surface-card overflow-hidden rounded-2xl border transition-shadow ${
        isSelected
          ? 'border-primary ring-primary-border shadow-md ring-2'
          : 'border-border hover:border-primary-border shadow-sm hover:shadow-md'
      }`}
    >
      <Link href={card.href} prefetch className="flex flex-col focus:outline-none sm:flex-row">
        <div className="bg-surface-muted relative h-48 w-full shrink-0 overflow-hidden sm:h-auto sm:w-56">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageSrc}
            alt={card.title}
            loading="lazy"
            onError={() => {
              setImageFailed(true);
            }}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
          <span className="bg-surface-card/95 text-ink absolute top-3 left-3 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm">
            {card.genderLabel}
          </span>
        </div>

        <div className="flex flex-1 flex-col justify-between gap-3 p-4 sm:p-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-ink group-hover:text-primary text-base font-bold sm:text-lg">
                  {card.title}
                </h2>
                <p className="text-ink-muted text-sm">
                  {card.locationLine}
                  {card.distanceLabel ? ` · ${card.distanceLabel}` : ''}
                </p>
              </div>

              <div className="shrink-0 text-right">
                {card.isRated ? (
                  <span className="bg-accent-soft text-accent-ink inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold">
                    <span aria-hidden="true">★</span>
                    <span>{card.ratingText}</span>
                    {card.reviewCountLabel ? (
                      <span className="text-ink-muted font-medium">{card.reviewCountLabel}</span>
                    ) : null}
                  </span>
                ) : (
                  <span className="bg-surface-muted text-ink-muted inline-flex items-center rounded-lg px-2 py-1 text-xs font-medium">
                    {card.ratingText}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {card.visibleAmenities.map((amenity) => (
                <span
                  key={amenity.code}
                  className="border-border bg-surface text-ink-body rounded-md border px-2 py-0.5 text-xs font-medium"
                >
                  {amenity.label}
                </span>
              ))}
              {card.extraAmenitiesCountLabel ? (
                <span className="bg-primary-soft text-primary rounded-md px-2 py-0.5 text-xs font-semibold">
                  {card.extraAmenitiesCountLabel}
                </span>
              ) : null}
            </div>
          </div>

          <div className="border-border flex flex-wrap items-center justify-between gap-3 border-t pt-3">
            <BedAvailabilityPips
              pips={card.bedPips}
              label={card.bedAvailabilityLabel}
              hasAvailableBeds={card.hasAvailableBeds}
            />

            <div className="flex items-baseline gap-1.5">
              <span className="text-primary text-lg font-extrabold">{card.fromRentLabel}</span>
              <span className="text-ink-muted text-xs font-medium">{t('property.perMonth')}</span>
            </div>
          </div>
        </div>
      </Link>
    </article>
  );
}
