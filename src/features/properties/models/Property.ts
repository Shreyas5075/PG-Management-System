/**
 * Domain models. These are what repositories return — never a DB row.
 *
 * Two rules hold the layering together:
 *  - camelCase here, snake_case only in the DTO/mapper inside repositories/
 *  - no formatting. `monthlyRent` is a number in rupees, not "₹8,500". The
 *    ViewModel formats; the model stays comparable and testable.
 */

export type GenderPolicy = 'male' | 'female' | 'coed';
export type PropertyStatus = 'draft' | 'pending_review' | 'active' | 'suspended';
export type RoomType = 'single' | 'double' | 'triple' | 'shared';

export const SSSK_FLAGSHIP_SLUG = 'shree-swami-samarth-krupa-boys-pg-balewadi';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface BedSlot {
  id: string;
  roomId: string;
  bedLabel: string;
  isOccupied: boolean;
}

export type PgServiceCategory = 'meals' | 'connectivity' | 'housekeeping' | 'safety' | 'utilities';

export interface PgServiceItem {
  code: string;
  category: PgServiceCategory;
  title: string;
  description: string;
  timing: string | null;
  includedInRent: boolean;
}

export interface NearbyLandmark {
  name: string;
  distanceText: string;
  category: string;
}

export interface Room {
  id: string;
  propertyId: string;
  roomNumber: string;
  roomType: RoomType;
  /** Rupees per month. */
  monthlyRent: number;
  securityDeposit: number;
  totalBeds: number;
  availableBeds: number;
  hasAc: boolean;
  hasAttachedBathroom: boolean;
  floor: number | null;
  beds: BedSlot[];
}

export interface PropertyImage {
  id: string;
  /** Storage path, not a URL. Signed URLs are minted server-side per request. */
  storagePath: string;
  /** Resolved short-TTL signed URL or curated local asset path for rendering. */
  signedUrl: string | null;
  sortOrder: number;
  isCover: boolean;
}

export interface Amenity {
  code: string;
  labelKey: string;
  category: string;
  sortOrder: number;
}

/** Narrow public owner card. Phone is never part of any public projection. */
export interface OwnerPublicCard {
  ownerId: string;
  fullName: string;
  isVerified: boolean;
  avgResponseMinutes: number | null;
}

export interface PropertyReview {
  id: string;
  propertyId: string;
  authorDisplayName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

/** Lean projection backing a result card. Section 8: never over-fetch to fill a card. */
export interface PropertySummary {
  id: string;
  slug: string;
  branchLabel: string;
  isFlagship: boolean;
  title: string;
  city: string;
  locality: string;
  genderPolicy: GenderPolicy;
  location: GeoPoint;
  /** Cheapest room, used as the "from ₹X" figure. */
  startingRent: number;
  availableBeds: number;
  totalBeds: number;
  coverImagePath: string | null;
  coverImageUrl: string | null;
  amenityCodes: string[];
  averageRating: number | null;
  reviewCount: number;
  /** Metres from the search origin, when the query was geo-anchored. */
  distanceMeters: number | null;
}

/** Full detail. Only the detail endpoint returns this. */
export interface Property extends PropertySummary {
  description: string;
  addressLine: string;
  pincode: string;
  status: PropertyStatus;
  ownerId: string;
  ownerCard: OwnerPublicCard;
  rules: PropertyRules;
  services: PgServiceItem[];
  nearbyLandmarks: NearbyLandmark[];
  rooms: Room[];
  images: PropertyImage[];
  createdAt: string;
  updatedAt: string;
}

export interface PropertyRules {
  gateClosingTime: string | null;
  visitorsAllowed: boolean;
  smokingAllowed: boolean;
  alcoholAllowed: boolean;
  nonVegAllowed: boolean;
  noticePeriodDays: number | null;
}
