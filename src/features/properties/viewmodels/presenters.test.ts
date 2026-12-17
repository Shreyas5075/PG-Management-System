import { describe, expect, it } from 'vitest';
import { SEED_AMENITIES, SEED_PROPERTIES, SEED_REVIEWS } from '../repositories/seedProperties';
import {
  identifyMostRestrictiveFilter,
  toPropertyCardViewModel,
  toPropertyDetailViewModel,
  toReviewViewModels,
} from './presenters';

describe('property presenters', () => {
  it('renders unrated properties as "Not rated yet" rather than 0.0', () => {
    const unrated = SEED_PROPERTIES.find((p) => p.slug === 'viman-nagar-colive-studio-pg')!;
    const card = toPropertyCardViewModel(unrated);

    expect(card.isRated).toBe(false);
    expect(card.ratingText).toBe('Not rated yet');
    expect(card.reviewCountLabel).toBeNull();
  });

  it('formats Balewadi launch PG rent, beds, and amenities without exposing owner phone', () => {
    const launch = SEED_PROPERTIES[0]!;
    const amenityMap = new Map(SEED_AMENITIES.map((a) => [a.code, a]));
    const card = toPropertyCardViewModel(launch, amenityMap);

    expect(card.startingRentFormatted).toBe('₹8,500');
    expect(card.hasAvailableBeds).toBe(true);
    expect(card.bedAvailabilityLabel).toBe('4 beds free');
    expect(card.visibleAmenities).toHaveLength(4);
    expect(card.extraAmenitiesCountLabel).toBe('+5 more');

    const detail = toPropertyDetailViewModel(launch, SEED_AMENITIES);
    expect(detail.ownerCard.fullName).toBe('Rajesh Kulkarni');
    expect(detail.ownerCard.isVerified).toBe(true);
    expect(detail.ownerCard).not.toHaveProperty('phone');
    expect(detail.rooms).toHaveLength(3);
  });

  it('identifies the narrowest active filter for empty state callouts', () => {
    expect(identifyMostRestrictiveFilter({ city: 'Pune', maxRent: 4000 })?.key).toBe('maxRent');
    expect(identifyMostRestrictiveFilter({ city: 'Pune', amenities: ['ac'] })?.key).toBe(
      'amenities',
    );
    expect(identifyMostRestrictiveFilter({ city: 'Pune' })?.key).toBe('city');
    expect(identifyMostRestrictiveFilter({})).toBeNull();
  });

  it('formats review items cleanly', () => {
    const formatted = toReviewViewModels(SEED_REVIEWS.slice(0, 1));
    expect(formatted[0]?.ratingText).toBe('5.0');
    expect(formatted[0]?.authorDisplayName).toBe('Rohan S.');
  });
});
