import { Suspense, type ReactElement } from 'react';
import { getServerRepositories } from '@/core/di/server';
import { AppError, ErrorCode } from '@/core/errors';
import { SkeletonBox } from '@/core/ui';
import { SSSK_FLAGSHIP_SLUG } from '@/features/properties/models/Property';
import { PgPortalScreen } from '@/features/properties/views/PgPortalScreen';

export const dynamic = 'force-dynamic';

interface HomePageProps {
  searchParams: Promise<{ wing?: string }>;
}

function PortalFallback(): ReactElement {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <SkeletonBox className="h-44 w-full rounded-3xl" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SkeletonBox className="h-48 w-full rounded-2xl" />
        <SkeletonBox className="h-48 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export default async function HomePage({ searchParams }: HomePageProps): Promise<ReactElement> {
  const { wing } = await searchParams;
  const trimmedWing = wing?.trim();
  const requestedSlug =
    trimmedWing !== undefined && trimmedWing.length > 0 ? trimmedWing : SSSK_FLAGSHIP_SLUG;
  const repositories = await getServerRepositories();

  const [branches, amenities] = await Promise.all([
    repositories.properties.listBranches(),
    repositories.properties.listAmenities(),
  ]);

  let activeSlug = requestedSlug;
  let initialProperty;
  try {
    initialProperty = await repositories.properties.getBySlug(requestedSlug);
  } catch (err) {
    if (
      AppError.is(err) &&
      err.code === ErrorCode.NOT_FOUND &&
      requestedSlug !== SSSK_FLAGSHIP_SLUG
    ) {
      activeSlug = SSSK_FLAGSHIP_SLUG;
      initialProperty = await repositories.properties.getBySlug(SSSK_FLAGSHIP_SLUG);
    } else {
      throw err;
    }
  }

  return (
    <Suspense fallback={<PortalFallback />}>
      <PgPortalScreen
        initial={{
          initialSlug: activeSlug,
          initialProperty,
          initialBranches: branches,
          initialAmenities: amenities,
        }}
      />
    </Suspense>
  );
}
