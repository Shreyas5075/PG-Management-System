import type { ReactElement } from 'react';

interface BedAvailabilityPipsProps {
  pips: boolean[];
  label: string;
  hasAvailableBeds: boolean;
}

/**
 * Renders bed availability pips.
 * Semantic design rule: green is reserved exclusively for free-bed indicators.
 */
export function BedAvailabilityPips({
  pips,
  label,
  hasAvailableBeds,
}: BedAvailabilityPipsProps): ReactElement {
  return (
    <div className="inline-flex items-center gap-2" aria-label={label}>
      <span className="inline-flex items-center gap-1" aria-hidden="true">
        {pips.map((isFree, index) => (
          <span
            key={index}
            className={
              isFree
                ? 'bg-bed-free ring-bed-free-border h-2.5 w-2.5 rounded-full ring-1'
                : 'bg-surface-muted ring-border h-2.5 w-2.5 rounded-full ring-1'
            }
          />
        ))}
      </span>
      <span
        className={
          hasAvailableBeds
            ? 'bg-bed-free-soft text-bed-free rounded-full px-2.5 py-0.5 text-xs font-semibold'
            : 'bg-surface-muted text-ink-muted rounded-full px-2.5 py-0.5 text-xs font-semibold'
        }
      >
        {label}
      </span>
    </div>
  );
}
