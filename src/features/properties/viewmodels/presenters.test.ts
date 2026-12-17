import { describe, expect, it } from 'vitest';
import { SEED_AMENITIES, SEED_PROPERTIES, SEED_REVIEWS } from '../repositories/seedProperties';
import {
  identifyMostRestrictiveFilter,
  toBranchTabViewModels,
  toPropertyCardViewModel,
  toPropertyDetailViewModel,
  toReviewViewModels,
} from './presenters';

describe('property presenters', () => {
  it('renders unrated wings as "Not rated yet" rather than 0.0', () => {
    const unrated = SEED_PROPERTIES.find(
      (p) => p.slug === 'shree-swami-samarth-krupa-studio-baner',
    )!;
    const card = toPropertyCardViewModel(unrated);

    expect(card.isRated).toBe(false);
    expect(card.ratingText).toBe('Not rated yet');
    expect(card.reviewCountLabel).toBeNull();
  });

  it('formats Balewadi launch PG rent, individual beds, services, and management card without phone', () => {
    const launch = SEED_PROPERTIES[0]!;
    const amenityMap = new Map(SEED_AMENITIES.map((a) => [a.code, a]));
    const card = toPropertyCardViewModel(launch, amenityMap);

    expect(card.startingRentFormatted).toBe('₹8,500');
    expect(card.hasAvailableBeds).toBe(true);
    expect(card.bedAvailabilityLabel).toBe('5 beds free');
    expect(card.visibleAmenities).toHaveLength(4);
    expect(card.extraAmenitiesCountLabel).toBe('+7 more');

    const detail = toPropertyDetailViewModel(launch, SEED_AMENITIES);
    expect(detail.ownerCard.fullName).toBe('Shree Swami Samarth Krupa PG Management');
    expect(detail.ownerCard.isVerified).toBe(true);
    expect(detail.ownerCard).not.toHaveProperty('phone');
    expect(detail.rooms).toHaveLength(4);
    expect(detail.rooms[0]?.roomNumberLabel).toBe('Room 101');
    expect(detail.rooms[0]?.beds[0]?.isFree).toBe(true);
    expect(detail.services.length).toBeGreaterThanOrEqual(5);

    const tabs = toBranchTabViewModels([launch]);
    expect(tabs[0]?.branchLabel).toBe('Boys Wing · Balewadi High Street');
    expect(tabs[0]?.isFlagship).toBe(true);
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
