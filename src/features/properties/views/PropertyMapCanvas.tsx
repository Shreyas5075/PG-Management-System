'use client';

import { useMemo, type ReactElement } from 'react';
import { t } from '@/core/i18n';
import type { PropertyCardViewModel } from '../viewmodels/presenters';

interface PropertyMapCanvasProps {
  items: PropertyCardViewModel[];
  selectedPropertyId: string | null;
  isLoading: boolean;
  onSelectProperty: (id: string) => void;
}

interface PositionedPin {
  item: PropertyCardViewModel;
  xPercent: number;
  yPercent: number;
}

function projectPins(items: PropertyCardViewModel[]): PositionedPin[] {
  if (items.length === 0) return [];
  const lats = items.map((item) => item.location.lat);
  const lngs = items.map((item) => item.location.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const latSpan = Math.max(maxLat - minLat, 0.04);
  const lngSpan = Math.max(maxLng - minLng, 0.04);

  return items.map((item) => {
    const xRaw = ((item.location.lng - minLng) / lngSpan) * 76 + 12;
    const yRaw = 88 - ((item.location.lat - minLat) / latSpan) * 72;
    return {
      item,
      xPercent: Math.min(90, Math.max(10, xRaw)),
      yPercent: Math.min(88, Math.max(12, yRaw)),
    };
  });
}

/**
 * Interactive PG coordinate map loaded dynamically (`next/dynamic`) so it stays
 * out of the initial search JS bundle (Doc 02).
 */
export function PropertyMapCanvas({
  items,
  selectedPropertyId,
  isLoading,
  onSelectProperty,
}: PropertyMapCanvasProps): ReactElement {
  const pins = useMemo(() => projectPins(items), [items]);
  const selected = items.find((item) => item.id === selectedPropertyId) ?? items[0] ?? null;

  return (
    <section
      aria-label={t('search.mapHeading')}
      className={`border-border bg-surface-card flex flex-col overflow-hidden rounded-2xl border shadow-sm transition-opacity ${
        isLoading ? 'opacity-60' : 'opacity-100'
      }`}
    >
      <div className="border-border bg-surface flex items-center justify-between border-b px-4 py-3">
        <div>
          <h2 className="text-ink text-sm font-bold">{t('search.mapHeading')}</h2>
          <p className="text-ink-muted text-xs">{t('search.mapSelectHint')}</p>
        </div>
        <span className="text-ink-muted inline-flex items-center gap-1.5 text-xs font-medium">
          <span aria-hidden="true" className="bg-bed-free h-2.5 w-2.5 rounded-full" />
          {t('search.mapLegendFree')}
        </span>
      </div>

      <div className="bg-primary-soft/50 relative h-80 w-full overflow-hidden sm:h-[28rem]">
        <svg
          aria-hidden="true"
          viewBox="0 0 400 300"
          className="h-full w-full"
          preserveAspectRatio="none"
        >
          <defs>
            <pattern id="pg-map-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="var(--color-primary-border)"
                strokeWidth="0.7"
              />
            </pattern>
          </defs>
          <rect width="400" height="300" fill="url(#pg-map-grid)" />
          <path
            d="M 20 65 Q 160 120 380 85"
            fill="none"
            stroke="var(--color-primary-border)"
            strokeWidth="2.5"
            strokeDasharray="6 6"
          />
          <path
            d="M 65 260 Q 210 185 350 215"
            fill="none"
            stroke="var(--color-primary-border)"
            strokeWidth="2"
          />
        </svg>

        {pins.length === 0 ? (
          <div className="text-ink-muted absolute inset-0 flex items-center justify-center p-6 text-center text-sm">
            {t('search.mapEmpty')}
          </div>
        ) : (
          pins.map(({ item, xPercent, yPercent }) => {
            const active = item.id === selectedPropertyId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectProperty(item.id);
                }}
                style={{ left: `${xPercent}%`, top: `${yPercent}%` }}
                aria-label={`${item.title} (${item.startingRentFormatted})`}
                className={`absolute inline-flex min-h-9 -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold shadow-md transition-transform ${
                  active
                    ? 'bg-primary text-surface-card ring-accent z-20 scale-110 ring-2'
                    : 'border-primary-border bg-surface-card text-ink hover:border-primary z-10 border hover:scale-105'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={
                    item.hasAvailableBeds
                      ? 'bg-bed-free h-2 w-2 rounded-full'
                      : 'bg-ink-muted h-2 w-2 rounded-full'
                  }
                />
                <span>{item.startingRentFormatted}</span>
              </button>
            );
          })
        )}
      </div>

      {selected ? (
        <div className="border-border bg-surface-card flex items-center justify-between gap-3 border-t p-3.5 text-sm">
          <div className="min-w-0">
            <p className="text-ink truncate font-bold">{selected.title}</p>
            <p className="text-ink-muted truncate text-xs">
              {selected.locationLine} · {selected.bedAvailabilityLabel}
            </p>
          </div>
          <span className="text-primary shrink-0 font-bold">{selected.fromRentLabel}</span>
        </div>
      ) : null}
    </section>
  );
}
