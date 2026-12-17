import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SEED_AMENITIES, SEED_PROPERTIES } from '../repositories/seedProperties';
import { toPropertyCardViewModel } from '../viewmodels/presenters';
import type { PropertySearchViewModelState } from '../viewmodels/usePropertySearchViewModel';
import { PropertySearchView } from './PropertySearchView';

function makeBaseState(
  overrides: Partial<PropertySearchViewModelState> = {},
): PropertySearchViewModelState {
  const amenityMap = new Map(SEED_AMENITIES.map((a) => [a.code, a]));
  return {
    queryText: '',
    localityText: '',
    filters: {},
    items: [
      toPropertyCardViewModel(SEED_PROPERTIES[0]!, amenityMap),
      toPropertyCardViewModel(SEED_PROPERTIES[2]!, amenityMap), // unrated Baner Studio Wing
    ],
    amenitiesCatalog: [{ code: 'wifi', label: 'High-speed Wi-Fi' }],
    viewMode: 'list',
    selectedPropertyId: null,
    droppedInvalidParamsNotice: null,
    isLoadingFirstPage: false,
    isLoadingNextPage: false,
    isEmpty: false,
    isError: false,
    errorMessage: null,
    hasMore: false,
    resultsCountLabel: '2 PGs found',
    mostRestrictiveFilter: null,
    setQueryText: vi.fn(),
    setLocalityText: vi.fn(),
    setCity: vi.fn(),
    setMinRent: vi.fn(),
    setMaxRent: vi.fn(),
    setGender: vi.fn(),
    toggleRoomType: vi.fn(),
    toggleAmenity: vi.fn(),
    setSort: vi.fn(),
    setViewMode: vi.fn(),
    setSelectedPropertyId: vi.fn(),
    clearAllFilters: vi.fn(),
    loadMore: vi.fn(),
    retry: vi.fn(),
    ...overrides,
  };
}

describe('PropertySearchView', () => {
  it('renders loading skeletons without failing', () => {
    const { container } = render(
      <PropertySearchView vm={makeBaseState({ isLoadingFirstPage: true, items: [] })} />,
    );
    expect(container.querySelectorAll('[aria-busy="true"]').length).toBeGreaterThan(0);
  });

  it('renders empty state calling out narrowest filter and clears it on click', async () => {
    const user = userEvent.setup();
    const clearMock = vi.fn();
    render(
      <PropertySearchView
        vm={makeBaseState({
          isEmpty: true,
          items: [],
          mostRestrictiveFilter: { label: 'Max rent', clear: clearMock },
        })}
      />,
    );

    expect(screen.getByText('No PGs match these filters')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear Max rent' }));
    expect(clearMock).toHaveBeenCalledTimes(1);
  });

  it('renders error banner and retries on click', async () => {
    const user = userEvent.setup();
    const retryMock = vi.fn();
    render(
      <PropertySearchView
        vm={makeBaseState({
          isError: true,
          errorMessage: 'Network connection lost. Check your internet and try again.',
          retry: retryMock,
        })}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Network connection lost');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retryMock).toHaveBeenCalledTimes(1);
  });

  it('renders rated launch PG and unrated PG ("Not rated yet")', () => {
    render(<PropertySearchView vm={makeBaseState()} />);

    expect(
      screen.getByRole('heading', {
        name: 'Shree Swami Samarth Krupa Boys PG — Balewadi High Street',
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('From ₹8,500').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('5 beds free')).toBeInTheDocument();
    expect(screen.getByText('Not rated yet')).toBeInTheDocument();
  });
});
