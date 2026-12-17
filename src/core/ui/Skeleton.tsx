import type { ReactElement } from 'react';

interface SkeletonBoxProps {
  className?: string;
}

export function SkeletonBox({ className = '' }: SkeletonBoxProps): ReactElement {
  return (
    <div aria-hidden="true" className={`bg-surface-muted animate-pulse rounded-lg ${className}`} />
  );
}
