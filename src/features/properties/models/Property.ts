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

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface Room {
  id: string;
  propertyId: string;
  roomType: RoomType;
  /** Rupees per month. */
  monthlyRent: number;
  securityDeposit: number;
  totalBeds: number;
  availableBeds: number;
  hasAc: boolean;
  hasAttachedBathroom: boolean;
  floor: number | null;
}

export interface PropertyImage {
  id: string;
  /** Storage path, not a URL. Signed URLs are minted server-side per request. */
  storagePath: string;
  sortOrder: number;
  isCover: boolean;
}

/** Lean projection backing a result card. Section 8: never over-fetch to fill a card. */
export interface PropertySummary {
  id: string;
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
  rules: PropertyRules;
  amenityCodes: string[];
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
