import { t } from '@/core/i18n';
import { formatDistance, formatRatingScore, formatRupees, formatShortDate } from '@/lib/format';
import type {
  Amenity,
  GeoPoint,
  NearbyLandmark,
  PgServiceCategory,
  Property,
  PropertyReview,
  PropertySummary,
  Room,
  RoomType,
} from '../models/Property';
import type { PropertySearchFilters } from '../models/PropertySearch';

export interface AmenityBadgeView {
  code: string;
  label: string;
  category: string;
}

export interface PropertyCardViewModel {
  id: string;
  slug: string;
  href: `/pg/${string}`;
  title: string;
  locality: string;
  city: string;
  locationLine: string;
  location: GeoPoint;
  genderLabel: string;
  startingRentFormatted: string;
  fromRentLabel: string;
  availableBeds: number;
  totalBeds: number;
  hasAvailableBeds: boolean;
  bedAvailabilityLabel: string;
  bedPips: boolean[];
  coverImageUrl: string | null;
  isRated: boolean;
  ratingText: string;
  reviewCountLabel: string | null;
  distanceLabel: string | null;
  visibleAmenities: AmenityBadgeView[];
  extraAmenitiesCountLabel: string | null;
}

export interface BedSlotViewModel {
  id: string;
  bedLabel: string;
  isFree: boolean;
  statusLabel: string;
}

export interface RoomViewModel {
  id: string;
  roomNumberLabel: string;
  roomType: RoomType;
  roomTypeLabel: string;
  monthlyRentFormatted: string;
  depositFormatted: string;
  floorLabel: string;
  hasAc: boolean;
  acLabel: string;
  bathLabel: string;
  availableBeds: number;
  totalBeds: number;
  hasAvailableBeds: boolean;
  bedAvailabilityLabel: string;
  bedPips: boolean[];
  beds: BedSlotViewModel[];
}

export interface PgServiceViewModel {
  code: string;
  category: PgServiceCategory;
  title: string;
  description: string;
  timing: string | null;
  includedInRent: boolean;
  billingBadgeLabel: string;
}

export interface BranchTabViewModel {
  id: string;
  slug: string;
  branchLabel: string;
  genderLabel: string;
  isFlagship: boolean;
  fromRentLabel: string;
  availableBeds: number;
  totalBeds: number;
  hasAvailableBeds: boolean;
  bedAvailabilityLabel: string;
}

export interface PropertyRuleViewModel {
  key: string;
  label: string;
  value: string;
  isPermitted: boolean | null;
}

export interface PropertyDetailViewModel {
  id: string;
  slug: string;
  branchLabel: string;
  isFlagship: boolean;
  title: string;
  description: string;
  fullAddress: string;
  city: string;
  locality: string;
  pincode: string;
  location: GeoPoint;
  genderLabel: string;
  startingRentFormatted: string;
  fromRentLabel: string;
  availableBeds: number;
  totalBeds: number;
  hasAvailableBeds: boolean;
  totalBedsSummaryLabel: string;
  isRated: boolean;
  ratingText: string;
  reviewCountLabel: string | null;
  images: { id: string; url: string | null; alt: string; isCover: boolean }[];
  hasImages: boolean;
  rooms: RoomViewModel[];
  amenities: AmenityBadgeView[];
  services: PgServiceViewModel[];
  nearbyLandmarks: NearbyLandmark[];
  rules: PropertyRuleViewModel[];
  ownerCard: {
    fullName: string;
    isVerified: boolean;
    verificationBadgeLabel: string;
    responseTimeLabel: string;
    contactPrivacyNote: string;
  };
}

export interface ReviewItemViewModel {
  id: string;
  authorDisplayName: string;
  rating: number;
  ratingText: string;
  comment: string;
  dateLabel: string;
}

export interface RestrictiveFilterCallout {
  key: keyof PropertySearchFilters;
  label: string;
}

const MAX_DISPLAY_PIPS = 8;
const MAX_CARD_AMENITIES = 4;

export function buildBedPips(availableBeds: number, totalBeds: number): boolean[] {
  const cappedTotal = Math.max(0, Math.min(totalBeds, MAX_DISPLAY_PIPS));
  if (cappedTotal === 0) return [];
  const ratioFree = totalBeds > 0 ? Math.round((availableBeds / totalBeds) * cappedTotal) : 0;
  const freePips = availableBeds > 0 ? Math.max(1, Math.min(cappedTotal, ratioFree)) : 0;
  return Array.from({ length: cappedTotal }, (_, index) => index < freePips);
}

export function formatBedAvailabilityLabel(availableBeds: number): string {
  if (availableBeds <= 0) return t('property.noBedsLeft');
  if (availableBeds === 1) return t('property.bedLeftSingle');
  return t('property.bedsLeft', { count: availableBeds });
}

export function toPropertyCardViewModel(
  summary: PropertySummary,
  amenityLookup?: ReadonlyMap<string, Amenity>,
): PropertyCardViewModel {
  const isRated = summary.averageRating !== null && summary.reviewCount > 0;
  const startingRentFormatted = formatRupees(summary.startingRent);

  const visibleAmenities = summary.amenityCodes.slice(0, MAX_CARD_AMENITIES).map((code) => {
    const found = amenityLookup?.get(code);
    return {
      code,
      label: t(found?.labelKey ?? `amenities.${code}`),
      category: found?.category ?? 'essentials',
    };
  });

  const extraCount = summary.amenityCodes.length - MAX_CARD_AMENITIES;

  return {
    id: summary.id,
    slug: summary.slug,
    href: `/pg/${summary.slug}`,
    title: summary.title,
    locality: summary.locality,
    city: summary.city,
    locationLine: `${summary.locality}, ${summary.city}`,
    location: summary.location,
    genderLabel: t(`property.gender.${summary.genderPolicy}`),
    startingRentFormatted,
    fromRentLabel: t('property.fromRent', { rent: startingRentFormatted }),
    availableBeds: summary.availableBeds,
    totalBeds: summary.totalBeds,
    hasAvailableBeds: summary.availableBeds > 0,
    bedAvailabilityLabel: formatBedAvailabilityLabel(summary.availableBeds),
    bedPips: buildBedPips(summary.availableBeds, summary.totalBeds),
    coverImageUrl: summary.coverImageUrl,
    isRated,
    ratingText:
      isRated && summary.averageRating !== null
        ? formatRatingScore(summary.averageRating)
        : t('property.notRatedYet'),
    reviewCountLabel: isRated
      ? summary.reviewCount === 1
        ? t('property.reviewCountSingle')
        : t('property.reviewCount', { count: summary.reviewCount })
      : null,
    distanceLabel: summary.distanceMeters !== null ? formatDistance(summary.distanceMeters) : null,
    visibleAmenities,
    extraAmenitiesCountLabel:
      extraCount > 0 ? t('property.moreAmenities', { count: extraCount }) : null,
  };
}

function toRoomViewModel(room: Room): RoomViewModel {
  return {
    id: room.id,
    roomNumberLabel: t('portal.roomLabel', { number: room.roomNumber }),
    roomType: room.roomType,
    roomTypeLabel: t(`property.roomTypes.${room.roomType}`),
    monthlyRentFormatted: formatRupees(room.monthlyRent),
    depositFormatted: formatRupees(room.securityDeposit),
    floorLabel:
      room.floor === null || room.floor === 0
        ? t('property.roomGroundFloor')
        : t('property.roomFloor', { floor: room.floor }),
    hasAc: room.hasAc,
    acLabel: room.hasAc ? t('property.roomAc') : t('property.roomNonAc'),
    bathLabel: room.hasAttachedBathroom
      ? t('property.roomAttachedBath')
      : t('property.roomSharedBath'),
    availableBeds: room.availableBeds,
    totalBeds: room.totalBeds,
    hasAvailableBeds: room.availableBeds > 0,
    bedAvailabilityLabel: formatBedAvailabilityLabel(room.availableBeds),
    bedPips: buildBedPips(room.availableBeds, room.totalBeds),
    beds: room.beds.map((bed) => ({
      id: bed.id,
      bedLabel: bed.bedLabel,
      isFree: !bed.isOccupied,
      statusLabel: bed.isOccupied ? t('portal.bedOccupied') : t('portal.bedFree'),
    })),
  };
}

export function toBranchTabViewModels(branches: PropertySummary[]): BranchTabViewModel[] {
  return branches.map((branch) => {
    const startingRentFormatted = formatRupees(branch.startingRent);
    return {
      id: branch.id,
      slug: branch.slug,
      branchLabel: branch.branchLabel,
      genderLabel: t(`property.gender.${branch.genderPolicy}`),
      isFlagship: branch.isFlagship,
      fromRentLabel: t('property.fromRent', { rent: startingRentFormatted }),
      availableBeds: branch.availableBeds,
      totalBeds: branch.totalBeds,
      hasAvailableBeds: branch.availableBeds > 0,
      bedAvailabilityLabel: formatBedAvailabilityLabel(branch.availableBeds),
    };
  });
}

export function toPropertyDetailViewModel(
  property: Property,
  amenityCatalog: Amenity[] = [],
): PropertyDetailViewModel {
  const amenityLookup = new Map(amenityCatalog.map((item) => [item.code, item]));
  const isRated = property.averageRating !== null && property.reviewCount > 0;
  const startingRentFormatted = formatRupees(property.startingRent);

  const rules: PropertyRuleViewModel[] = [
    {
      key: 'gateTime',
      label: t('property.rules.gateTime'),
      value: property.rules.gateClosingTime ?? t('property.rules.noGateCurfew'),
      isPermitted: property.rules.gateClosingTime === null ? true : null,
    },
    {
      key: 'visitors',
      label: t('property.rules.visitors'),
      value: property.rules.visitorsAllowed
        ? t('property.rules.allowed')
        : t('property.rules.notAllowed'),
      isPermitted: property.rules.visitorsAllowed,
    },
    {
      key: 'nonVeg',
      label: t('property.rules.nonVeg'),
      value: property.rules.nonVegAllowed
        ? t('property.rules.vegAndNonVeg')
        : t('property.rules.vegOnly'),
      isPermitted: property.rules.nonVegAllowed,
    },
    {
      key: 'smoking',
      label: t('property.rules.smoking'),
      value: property.rules.smokingAllowed
        ? t('property.rules.allowed')
        : t('property.rules.notAllowed'),
      isPermitted: property.rules.smokingAllowed,
    },
    {
      key: 'alcohol',
      label: t('property.rules.alcohol'),
      value: property.rules.alcoholAllowed
        ? t('property.rules.allowed')
        : t('property.rules.notAllowed'),
      isPermitted: property.rules.alcoholAllowed,
    },
    {
      key: 'noticePeriod',
      label: t('property.rules.noticePeriod'),
      value:
        property.rules.noticePeriodDays !== null && property.rules.noticePeriodDays > 0
          ? t('property.rules.daysCount', { days: property.rules.noticePeriodDays })
          : t('property.rules.flexibleNotice'),
      isPermitted: null,
    },
  ];

  const images = property.images.map((img, index) => ({
    id: img.id,
    url: img.signedUrl,
    alt: `${property.title} - ${index + 1}`,
    isCover: img.isCover,
  }));

  return {
    id: property.id,
    slug: property.slug,
    branchLabel: property.branchLabel,
    isFlagship: property.isFlagship,
    title: property.title,
    description: property.description,
    fullAddress: `${property.addressLine}, ${property.locality}, ${property.city}`,
    city: property.city,
    locality: property.locality,
    pincode: property.pincode,
    location: property.location,
    genderLabel: t(`property.gender.${property.genderPolicy}`),
    startingRentFormatted,
    fromRentLabel: t('property.fromRent', { rent: startingRentFormatted }),
    availableBeds: property.availableBeds,
    totalBeds: property.totalBeds,
    hasAvailableBeds: property.availableBeds > 0,
    totalBedsSummaryLabel: t('property.totalBedsSummary', {
      available: property.availableBeds,
      total: property.totalBeds,
    }),
    isRated,
    ratingText:
      isRated && property.averageRating !== null
        ? formatRatingScore(property.averageRating)
        : t('property.notRatedYet'),
    reviewCountLabel: isRated
      ? property.reviewCount === 1
        ? t('property.reviewCountSingle')
        : t('property.reviewCount', { count: property.reviewCount })
      : null,
    images,
    hasImages: images.some((img) => img.url !== null),
    rooms: property.rooms.map(toRoomViewModel),
    amenities: property.amenityCodes.map((code) => {
      const found = amenityLookup.get(code);
      return {
        code,
        label: t(found?.labelKey ?? `amenities.${code}`),
        category: found?.category ?? 'essentials',
      };
    }),
    services: property.services.map((svc) => ({
      code: svc.code,
      category: svc.category,
      title: svc.title,
      description: svc.description,
      timing: svc.timing,
      includedInRent: svc.includedInRent,
      billingBadgeLabel: svc.includedInRent
        ? t('portal.serviceIncluded')
        : t('portal.serviceOptional'),
    })),
    nearbyLandmarks: property.nearbyLandmarks,
    rules,
    ownerCard: {
      fullName: property.ownerCard.fullName,
      isVerified: property.ownerCard.isVerified,
      verificationBadgeLabel: property.ownerCard.isVerified
        ? t('property.ownerVerified')
        : t('property.ownerUnverified'),
      responseTimeLabel:
        property.ownerCard.avgResponseMinutes !== null
          ? t('property.ownerResponseFast', { minutes: property.ownerCard.avgResponseMinutes })
          : t('property.ownerResponseDefault'),
      contactPrivacyNote: t('property.ownerContactHidden'),
    },
  };
}

export function toReviewViewModels(reviews: PropertyReview[]): ReviewItemViewModel[] {
  return reviews.map((review) => ({
    id: review.id,
    authorDisplayName: review.authorDisplayName,
    rating: review.rating,
    ratingText: formatRatingScore(review.rating),
    comment: review.comment,
    dateLabel: formatShortDate(review.createdAt),
  }));
}

export function identifyMostRestrictiveFilter(
  filters: PropertySearchFilters,
): RestrictiveFilterCallout | null {
  if (filters.maxRent !== undefined) {
    return { key: 'maxRent', label: t('search.maxRentLabel') };
  }
  if (filters.minRent !== undefined) {
    return { key: 'minRent', label: t('search.minRentLabel') };
  }
  if (filters.amenities && filters.amenities.length > 0) {
    return { key: 'amenities', label: t('search.amenitiesLabel') };
  }
  if (filters.roomTypes && filters.roomTypes.length > 0) {
    return { key: 'roomTypes', label: t('search.roomTypesLabel') };
  }
  if (filters.locality) {
    return { key: 'locality', label: t('search.localityLabel') };
  }
  if (filters.gender) {
    return { key: 'gender', label: t('search.genderLabel') };
  }
  if (filters.query) {
    return { key: 'query', label: t('search.searchLabel') };
  }
  if (filters.city) {
    return { key: 'city', label: t('search.cityLabel') };
  }
  return null;
}
