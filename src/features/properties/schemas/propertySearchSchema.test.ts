import { describe, expect, it } from 'vitest';
import { parseSearchParamsToFilters } from './propertySearchSchema';

describe('parseSearchParamsToFilters', () => {
  it('parses valid query params into typed filters', () => {
    const params = new URLSearchParams(
      'q=balewadi&city=Pune&minRent=6000&maxRent=15000&gender=male&roomTypes=single,double&amenities=wifi,food&sort=rent_asc',
    );
    const result = parseSearchParamsToFilters(params);

    expect(result.droppedInvalid).toBe(false);
    expect(result.filters).toEqual({
      query: 'balewadi',
      city: 'Pune',
      minRent: 6000,
      maxRent: 15000,
      gender: 'male',
      roomTypes: ['single', 'double'],
      amenities: ['wifi', 'food'],
      sort: 'rent_asc',
    });
  });

  it('drops invalid filters while preserving valid ones per Doc 02', () => {
    const params = new URLSearchParams(
      'city=Mumbai&gender=aliens&minRent=notanumber&amenities=wifi,bad$code&sort=bogus',
    );
    const result = parseSearchParamsToFilters(params);

    expect(result.droppedInvalid).toBe(true);
    expect(result.filters).toEqual({
      city: 'Mumbai',
      amenities: ['wifi'],
    });
  });

  it('drops inverted rent bounds cleanly', () => {
    const params = new URLSearchParams('city=Pune&minRent=20000&maxRent=5000');
    const result = parseSearchParamsToFilters(params);

    expect(result.droppedInvalid).toBe(true);
    expect(result.filters).toEqual({ city: 'Pune' });
  });
});
