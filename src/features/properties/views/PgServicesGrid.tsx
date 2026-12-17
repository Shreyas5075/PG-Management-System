import type { ReactElement } from 'react';
import { t } from '@/core/i18n';
import type { NearbyLandmark } from '../models/Property';
import type { PgServiceViewModel } from '../viewmodels/presenters';

interface PgServicesGridProps {
  services: PgServiceViewModel[];
  landmarks?: NearbyLandmark[];
}

export function PgServicesGrid({ services, landmarks = [] }: PgServicesGridProps): ReactElement {
  return (
    <div id="services" className="space-y-8">
      {services.length > 0 ? (
        <section aria-labelledby="services-heading" className="space-y-4">
          <div className="space-y-1">
            <h2 id="services-heading" className="text-ink text-xl font-bold">
              {t('portal.servicesHeading')}
            </h2>
            <p className="text-ink-muted text-sm">{t('portal.servicesSubtitle')}</p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {services.map((service) => (
              <article
                key={service.code}
                className="border-border bg-surface-card flex flex-col justify-between gap-3 rounded-2xl border p-5 shadow-sm"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-ink text-base font-bold">{service.title}</h3>
                    <span
                      className={
                        service.includedInRent
                          ? 'bg-primary-soft text-primary shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold'
                          : 'bg-accent-soft text-accent-ink shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold'
                      }
                    >
                      {service.billingBadgeLabel}
                    </span>
                  </div>
                  <p className="text-ink-body text-sm leading-relaxed">{service.description}</p>
                </div>

                {service.timing ? (
                  <p className="border-border text-ink-muted border-t pt-2.5 text-xs font-semibold">
                    {service.timing}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {landmarks.length > 0 ? (
        <section aria-labelledby="landmarks-heading" className="space-y-3">
          <h3 id="landmarks-heading" className="text-ink text-lg font-bold">
            {t('portal.landmarksHeading')}
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {landmarks.map((item) => (
              <div
                key={item.name}
                className="border-border bg-surface-card flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
              >
                <span className="text-ink font-semibold">{item.name}</span>
                <span className="text-primary shrink-0 text-xs font-bold">{item.distanceText}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
