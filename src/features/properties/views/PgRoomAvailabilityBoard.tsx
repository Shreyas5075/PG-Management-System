import type { ReactElement } from 'react';
import { t } from '@/core/i18n';
import { BedAvailabilityPips } from '@/core/ui';
import type { RoomViewModel } from '../viewmodels/presenters';
import type { RoomAvailabilityFilter, RoomFilterOption } from '../viewmodels/usePgPortalViewModel';

interface PgRoomAvailabilityBoardProps {
  rooms: RoomViewModel[];
  roomsCountLabel: string;
  roomFilters?: RoomFilterOption[];
  hasActiveRoomFilter?: boolean;
  onSelectFilter?: (filter: RoomAvailabilityFilter) => void;
  onResetFilter?: () => void;
  onRequestRoomBed?: (contextLabel: string) => void;
}

export function PgRoomAvailabilityBoard({
  rooms,
  roomsCountLabel,
  roomFilters,
  hasActiveRoomFilter = false,
  onSelectFilter,
  onResetFilter,
  onRequestRoomBed,
}: PgRoomAvailabilityBoardProps): ReactElement {
  return (
    <section id="availability" aria-labelledby="rooms-heading" className="space-y-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h2 id="rooms-heading" className="text-ink text-xl font-bold">
            {t('portal.roomFilterHeading')}
          </h2>
          <p className="text-ink-muted text-sm">{t('portal.roomFilterSubtitle')}</p>
        </div>
        <span className="text-ink-muted text-xs font-semibold">{roomsCountLabel}</span>
      </div>

      {roomFilters && roomFilters.length > 0 && onSelectFilter ? (
        <div
          role="group"
          aria-label={t('portal.roomFilterHeading')}
          className="flex flex-wrap gap-2"
        >
          {roomFilters.map((option) => (
            <button
              key={option.key}
              type="button"
              aria-pressed={option.isActive}
              onClick={() => {
                onSelectFilter(option.key);
              }}
              className={
                option.isActive
                  ? 'bg-primary text-surface-card min-h-10 rounded-full px-4 text-xs font-bold shadow-sm'
                  : 'border-border bg-surface-card text-ink-body hover:border-primary hover:text-primary min-h-10 rounded-full border px-4 text-xs font-semibold'
              }
            >
              {option.label}
            </button>
          ))}
        </div>
      ) : null}

      {rooms.length === 0 ? (
        <div className="border-border bg-surface-card space-y-3 rounded-2xl border p-6 text-center shadow-sm">
          <p className="text-ink text-base font-bold">{t('portal.roomsEmptyTitle')}</p>
          <p className="text-ink-muted text-sm">{t('portal.roomsEmptyHint')}</p>
          {hasActiveRoomFilter && onResetFilter ? (
            <button
              type="button"
              onClick={onResetFilter}
              className="bg-primary text-surface-card hover:bg-primary-hover min-h-11 rounded-xl px-4 text-sm font-bold"
            >
              {t('portal.roomsClearFilter')}
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {rooms.map((room) => (
            <article
              key={room.id}
              className="border-border bg-surface-card flex flex-col justify-between gap-4 rounded-2xl border p-5 shadow-sm"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-accent-ink text-xs font-bold tracking-wide uppercase">
                      {room.roomNumberLabel}
                    </span>
                    <h3 className="text-ink text-base font-bold">{room.roomTypeLabel}</h3>
                  </div>
                  <p className="text-primary text-lg font-extrabold">
                    {room.monthlyRentFormatted}
                    <span className="text-ink-muted text-xs font-normal">
                      {t('property.perMonth')}
                    </span>
                  </p>
                </div>

                <p className="text-ink-muted text-xs font-medium">
                  {t('property.roomDeposit', { amount: room.depositFormatted })} · {room.floorLabel}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  <span className="border-border bg-surface text-ink-body rounded-md border px-2 py-0.5 text-xs font-medium">
                    {room.acLabel}
                  </span>
                  <span className="border-border bg-surface text-ink-body rounded-md border px-2 py-0.5 text-xs font-medium">
                    {room.bathLabel}
                  </span>
                </div>

                {/* Per-bed slot board: green strictly reserved for Free beds */}
                <ul className="grid grid-cols-2 gap-1.5 pt-1" aria-label={room.roomNumberLabel}>
                  {room.beds.map((bed) => (
                    <li
                      key={bed.id}
                      className={
                        bed.isFree
                          ? 'border-bed-free-border bg-bed-free-soft text-bed-free flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs font-semibold'
                          : 'border-border bg-surface text-ink-muted flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs font-medium'
                      }
                    >
                      <span>{bed.bedLabel}</span>
                      <span>{bed.statusLabel}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-border flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                <BedAvailabilityPips
                  pips={room.bedPips}
                  label={room.bedAvailabilityLabel}
                  hasAvailableBeds={room.hasAvailableBeds}
                />
                {onRequestRoomBed ? (
                  <button
                    type="button"
                    disabled={!room.hasAvailableBeds}
                    onClick={() => {
                      onRequestRoomBed(`${room.roomNumberLabel} (${room.roomTypeLabel})`);
                    }}
                    className={
                      room.hasAvailableBeds
                        ? 'bg-primary text-surface-card hover:bg-primary-hover min-h-10 rounded-xl px-3.5 text-xs font-bold'
                        : 'border-border bg-surface-muted text-ink-muted min-h-10 cursor-not-allowed rounded-xl border px-3.5 text-xs font-semibold'
                    }
                  >
                    {room.hasAvailableBeds ? t('portal.bedBookCta') : t('portal.roomFullCta')}
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
