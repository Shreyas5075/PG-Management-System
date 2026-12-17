import type { ReactElement } from 'react';
import { SkeletonBox } from '@/core/ui';

export function PropertyCardSkeleton(): ReactElement {
  return (
    <div
      aria-hidden="true"
      className="border-border bg-surface-card flex flex-col overflow-hidden rounded-2xl border sm:flex-row"
    >
      <SkeletonBox className="h-48 w-full rounded-none sm:h-44 sm:w-56" />
      <div className="flex flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
        <div className="space-y-2">
          <div className="flex justify-between gap-4">
            <SkeletonBox className="h-5 w-2/3" />
            <SkeletonBox className="h-6 w-20" />
          </div>
          <SkeletonBox className="h-4 w-1/2" />
          <div className="flex gap-2 pt-2">
            <SkeletonBox className="h-5 w-16" />
            <SkeletonBox className="h-5 w-20" />
            <SkeletonBox className="h-5 w-14" />
          </div>
        </div>
        <div className="border-border flex items-center justify-between border-t pt-3">
          <SkeletonBox className="h-6 w-28" />
          <SkeletonBox className="h-6 w-24" />
        </div>
      </div>
    </div>
  );
}
