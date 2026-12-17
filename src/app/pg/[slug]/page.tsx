import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache, type ReactElement } from 'react';
import { getServerRepositories } from '@/core/di/server';
import { AppError, ErrorCode } from '@/core/errors';
import { toPropertyDetailViewModel } from '@/features/properties/viewmodels/presenters';
import { PropertyDetailView } from '@/features/properties/views/PropertyDetailView';

export const dynamic = 'force-dynamic';

interface PropertyDetailPageProps {
  params: Promise<{ slug: string }>;
}

// Deduplicate the SSR read between generateMetadata and page render per request.
const loadPropertyOrNotFound = cache(async (slug: string) => {
  const repositories = await getServerRepositories();
  try {
    const [property, amenities] = await Promise.all([
      repositories.properties.getBySlug(slug),
      repositories.properties.listAmenities(),
    ]);
    return { property, amenities };
  } catch (err) {
    if (AppError.is(err) && err.code === ErrorCode.NOT_FOUND) {
      notFound();
    }
    throw err;
  }
});

export async function generateMetadata({ params }: PropertyDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { property } = await loadPropertyOrNotFound(slug);
  const title = `${property.title} in ${property.locality}, ${property.city}`;
  return {
    title,
    description: property.description,
    alternates: { canonical: `/pg/${property.slug}` },
    openGraph: {
      title,
      description: property.description,
      type: 'website',
      url: `/pg/${property.slug}`,
    },
  };
}

export default async function PropertyDetailPage({
  params,
}: PropertyDetailPageProps): Promise<ReactElement> {
  const { slug } = await params;
  const { property, amenities } = await loadPropertyOrNotFound(slug);
  const detail = toPropertyDetailViewModel(property, amenities);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'LocalBusiness',
        name: property.title,
        description: property.description,
        address: {
          '@type': 'PostalAddress',
          streetAddress: property.addressLine,
          addressLocality: property.locality,
          addressRegion: 'Maharashtra',
          postalCode: property.pincode,
          addressCountry: 'IN',
        },
      },
      {
        '@type': 'Product',
        name: property.title,
        description: property.description,
        offers: {
          '@type': 'AggregateOffer',
          priceCurrency: 'INR',
          lowPrice: property.startingRent,
          offerCount: property.rooms.length,
        },
        ...(property.averageRating !== null && property.reviewCount > 0
          ? {
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: property.averageRating,
                reviewCount: property.reviewCount,
              },
            }
          : {}),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <PropertyDetailView detail={detail} />
    </>
  );
}
