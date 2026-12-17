import { z } from 'zod';

/**
 * Shared search filter and response DTO contracts.
 * Imported by both Next.js client/server code and the Supabase search edge function
 * without any Next.js or path-alias dependencies so Deno and Node share one truth.
 */
export const genderPolicySchema = z.enum(['male', 'female', 'coed']);
export const roomTypeSchema = z.enum(['single', 'double', 'triple', 'shared']);
export const propertySortSchema = z.enum([
  'relevance',
  'rent_asc',
  'rent_desc',
  'distance',
  'rating_desc',
]);

function nonEmptyTrimmed(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export const propertySearchFiltersSchema = z
  .object({
    query: z.string().max(120).optional().transform(nonEmptyTrimmed),
    city: z.string().max(60).optional().transform(nonEmptyTrimmed),
    locality: z.string().max(80).optional().transform(nonEmptyTrimmed),
    minRent: z.coerce.number().int().min(0).max(200_000).optional(),
    maxRent: z.coerce.number().int().min(0).max(200_000).optional(),
    gender: genderPolicySchema.optional(),
    roomTypes: z.array(roomTypeSchema).max(4).optional(),
    amenities: z
      .array(
        z
          .string()
          .trim()
          .regex(/^[a-z0-9_]+$/),
      )
      .max(20)
      .optional(),
    origin: z
      .object({
        lat: z.coerce.number().min(-90).max(90),
        lng: z.coerce.number().min(-180).max(180),
        radiusKm: z.coerce.number().positive().max(100),
      })
      .optional(),
    sort: propertySortSchema.optional(),
  })
  .refine(
    (data) =>
      data.minRent === undefined || data.maxRent === undefined || data.minRent <= data.maxRent,
    {
      message: 'Minimum rent cannot exceed maximum rent',
      path: ['minRent'],
    },
  );

export const propertySearchQuerySchema = propertySearchFiltersSchema.and(
  z.object({
    cursor: z.string().max(512).nullish(),
    limit: z.coerce.number().int().min(1).max(50).optional(),
  }),
);

export const propertySummaryDtoSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().min(1),
  branch_label: z.string().min(1).optional(),
  is_flagship: z.boolean().optional(),
  title: z.string().min(1),
  city: z.string().min(1),
  locality: z.string().min(1),
  gender_policy: genderPolicySchema,
  lat: z.number(),
  lng: z.number(),
  starting_rent: z.number().int().nonnegative(),
  available_beds: z.number().int().nonnegative(),
  total_beds: z.number().int().nonnegative(),
  cover_image_path: z.string().nullable(),
  cover_image_url: z.string().nullable().optional(),
  amenity_codes: z.array(z.string()),
  average_rating: z.number().nullable(),
  review_count: z.number().int().nonnegative(),
  distance_meters: z.number().nullable(),
});

export const propertySearchResponseSchema = z.array(propertySummaryDtoSchema);

export type PropertySearchFiltersInput = z.infer<typeof propertySearchFiltersSchema>;
export type PropertySummaryDto = z.infer<typeof propertySummaryDtoSchema>;

export interface ParsedSearchUrlResult {
  filters: PropertySearchFiltersInput;
  droppedInvalid: boolean;
}

/**
 * Parse URL query params leniently per Doc 02: invalid filters are dropped
 * and flagged (`droppedInvalid: true`) while valid filters continue running.
 */
export function parseSearchParamsToFilters(
  params: URLSearchParams | Record<string, string | string[] | undefined>,
): ParsedSearchUrlResult {
  const getOne = (key: string): string | undefined => {
    if (params instanceof URLSearchParams) {
      return params.get(key) ?? undefined;
    }
    const raw = params[key];
    return Array.isArray(raw) ? raw[0] : raw;
  };

  const getMany = (key: string): string[] | undefined => {
    const rawList =
      params instanceof URLSearchParams
        ? params.getAll(key)
        : Array.isArray(params[key])
          ? params[key]
          : params[key] !== undefined
            ? [params[key]]
            : [];
    const items = rawList
      .flatMap((entry) => entry.split(','))
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);
    return items.length > 0 ? items : undefined;
  };

  let droppedInvalid = false;
  const candidate: Record<string, unknown> = {};

  const query = getOne('q') ?? getOne('query');
  if (query !== undefined) {
    const parsed = z.string().max(120).safeParse(query);
    if (parsed.success) candidate.query = parsed.data.trim() || undefined;
    else droppedInvalid = true;
  }

  const city = getOne('city');
  if (city !== undefined) {
    const parsed = z.string().max(60).safeParse(city);
    if (parsed.success) candidate.city = parsed.data.trim() || undefined;
    else droppedInvalid = true;
  }

  const locality = getOne('locality');
  if (locality !== undefined) {
    const parsed = z.string().max(80).safeParse(locality);
    if (parsed.success) candidate.locality = parsed.data.trim() || undefined;
    else droppedInvalid = true;
  }

  const minRentRaw = getOne('minRent') ?? getOne('min_rent');
  if (minRentRaw !== undefined && minRentRaw !== '') {
    const parsed = z.coerce.number().int().min(0).max(200_000).safeParse(minRentRaw);
    if (parsed.success) candidate.minRent = parsed.data;
    else droppedInvalid = true;
  }

  const maxRentRaw = getOne('maxRent') ?? getOne('max_rent');
  if (maxRentRaw !== undefined && maxRentRaw !== '') {
    const parsed = z.coerce.number().int().min(0).max(200_000).safeParse(maxRentRaw);
    if (parsed.success) candidate.maxRent = parsed.data;
    else droppedInvalid = true;
  }

  if (
    typeof candidate.minRent === 'number' &&
    typeof candidate.maxRent === 'number' &&
    candidate.minRent > candidate.maxRent
  ) {
    delete candidate.minRent;
    delete candidate.maxRent;
    droppedInvalid = true;
  }

  const genderRaw = getOne('gender');
  if (genderRaw !== undefined && genderRaw !== '') {
    const parsed = genderPolicySchema.safeParse(genderRaw);
    if (parsed.success) candidate.gender = parsed.data;
    else droppedInvalid = true;
  }

  const roomTypesRaw = getMany('roomTypes') ?? getMany('room_type');
  if (roomTypesRaw) {
    const validRooms: z.infer<typeof roomTypeSchema>[] = [];
    for (const item of roomTypesRaw) {
      const parsed = roomTypeSchema.safeParse(item);
      if (parsed.success) validRooms.push(parsed.data);
      else droppedInvalid = true;
    }
    if (validRooms.length > 0) candidate.roomTypes = [...new Set(validRooms)];
  }

  const amenitiesRaw = getMany('amenities');
  if (amenitiesRaw) {
    const validAmenities: string[] = [];
    for (const item of amenitiesRaw) {
      const parsed = z
        .string()
        .trim()
        .regex(/^[a-z0-9_]+$/)
        .safeParse(item);
      if (parsed.success) validAmenities.push(parsed.data);
      else droppedInvalid = true;
    }
    if (validAmenities.length > 0) candidate.amenities = [...new Set(validAmenities)];
  }

  const latRaw = getOne('lat');
  const lngRaw = getOne('lng');
  const radiusRaw = getOne('radiusKm') ?? getOne('radius_km');
  if (latRaw !== undefined || lngRaw !== undefined || radiusRaw !== undefined) {
    const parsed = z
      .object({
        lat: z.coerce.number().min(-90).max(90),
        lng: z.coerce.number().min(-180).max(180),
        radiusKm: z.coerce.number().positive().max(100),
      })
      .safeParse({ lat: latRaw, lng: lngRaw, radiusKm: radiusRaw ?? 10 });
    if (parsed.success) candidate.origin = parsed.data;
    else droppedInvalid = true;
  }

  const sortRaw = getOne('sort');
  if (sortRaw !== undefined && sortRaw !== '') {
    const parsed = propertySortSchema.safeParse(sortRaw);
    if (parsed.success) candidate.sort = parsed.data;
    else droppedInvalid = true;
  }

  const finalParsed = propertySearchFiltersSchema.safeParse(candidate);
  return {
    filters: finalParsed.success ? finalParsed.data : {},
    droppedInvalid: droppedInvalid || !finalParsed.success,
  };
}
