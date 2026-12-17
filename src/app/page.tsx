import { Suspense, type ReactElement } from 'react';
import { PropertyCardSkeleton } from '@/features/properties/views/PropertyCardSkeleton';
import { PropertySearchScreen } from '@/features/properties/views/PropertySearchScreen';

function SearchFallback(): ReactElement {
  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-8 sm:px-6">
      {Array.from({ length: 6 }, (_, index) => (
        <PropertyCardSkeleton key={index} />
      ))}
    </div>
  );
}

export default function HomePage(): ReactElement {
  return (
    <Suspense fallback={<SearchFallback />}>
      <PropertySearchScreen />
    </Suspense>
  );
}
