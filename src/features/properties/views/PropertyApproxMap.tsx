'use client';

import type { ReactElement } from 'react';
import { t } from '@/core/i18n';

interface PropertyApproxMapProps {
  locality: string;
  city: string;
  pincode: string;
}

/**
 * Lazy-loaded approximate neighbourhood map at fixed height so the page never
 * shifts under the user's thumb (Doc 03). Exact door pin unlocks after booking.
 */
export function PropertyApproxMap({
  locality,
  city,
  pincode,
}: PropertyApproxMapProps): ReactElement {
  return (
    <div className="space-y-2.5">
      <div className="border-border bg-primary-soft/50 relative flex h-64 w-full items-center justify-center overflow-hidden rounded-2xl border">
        <svg
          aria-hidden="true"
          viewBox="0 0 400 220"
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="none"
        >
          <defs>
            <pattern id="detail-grid" width="36" height="36" patternUnits="userSpaceOnUse">
              <path
                d="M 36 0 L 0 0 0 36"
                fill="none"
                stroke="var(--color-primary-border)"
                strokeWidth="0.7"
              />
            </pattern>
          </defs>
          <rect width="400" height="220" fill="url(#detail-grid)" />
          <circle
            cx="200"
            cy="110"
            r="56"
            fill="var(--color-primary)"
            fillOpacity="0.12"
            stroke="var(--color-primary)"
            strokeWidth="2"
            strokeDasharray="5 5"
          />
          <circle cx="200" cy="110" r="9" fill="var(--color-accent)" />
        </svg>

        <div className="border-primary-border bg-surface-card/95 text-ink relative z-10 mt-24 rounded-full border px-4 py-1.5 text-xs font-bold shadow-sm">
          {locality}, {city} · {pincode}
        </div>
      </div>

      <p className="text-ink-muted text-xs">{t('property.mapApproximateNote')}</p>
    </div>
  );
}
