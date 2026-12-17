'use client';

import { useState, type ReactElement } from 'react';
import { t } from '@/core/i18n';

interface GalleryImage {
  id: string;
  url: string | null;
  alt: string;
  isCover: boolean;
}

interface PropertyGalleryProps {
  images: GalleryImage[];
  hasImages: boolean;
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
}

export function PropertyGallery({
  images,
  hasImages,
  selectedIndex,
  onSelectIndex,
}: PropertyGalleryProps): ReactElement {
  const [failedIds, setFailedIds] = useState<Set<string>>(() => new Set());

  if (!hasImages || images.length === 0) {
    return (
      <div className="border-border bg-primary-soft/60 flex h-72 w-full flex-col items-center justify-center rounded-2xl border p-6 text-center sm:h-96">
        <p className="text-ink text-base font-bold">{t('property.galleryEmpty')}</p>
      </div>
    );
  }

  const activeImage = images[selectedIndex] ?? images[0];
  const activeFailed = activeImage ? failedIds.has(activeImage.id) : true;
  const activeSrc =
    !activeFailed && activeImage?.url ? activeImage.url : '/images/pgs/placeholder-pg.svg';

  return (
    <section aria-label={t('property.sections.gallery')} className="space-y-3">
      <div className="border-border bg-surface-muted relative h-72 w-full overflow-hidden rounded-2xl border sm:h-96">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={activeSrc}
          alt={activeImage?.alt ?? t('property.galleryError')}
          onError={() => {
            if (activeImage) {
              setFailedIds((prev) => new Set(prev).add(activeImage.id));
            }
          }}
          className="h-full w-full object-cover"
        />
      </div>

      {images.length > 1 ? (
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {images.map((image, index) => {
            const thumbFailed = failedIds.has(image.id);
            const thumbSrc =
              !thumbFailed && image.url ? image.url : '/images/pgs/placeholder-pg.svg';
            const active = index === selectedIndex;

            return (
              <button
                key={image.id}
                type="button"
                aria-label={image.alt}
                aria-pressed={active}
                onClick={() => {
                  onSelectIndex(index);
                }}
                className={`h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                  active
                    ? 'border-primary ring-primary-border ring-2'
                    : 'border-border opacity-80 hover:opacity-100'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumbSrc}
                  alt=""
                  onError={() => {
                    setFailedIds((prev) => new Set(prev).add(image.id));
                  }}
                  className="h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
