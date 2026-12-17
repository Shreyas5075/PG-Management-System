import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createFakeRepositories, RepositoryProvider } from '@/core/di';
import { InMemoryPropertyRepository } from '../repositories/InMemoryPropertyRepository';
import { SEED_AMENITIES, SEED_PROPERTIES, SEED_REVIEWS } from '../repositories/seedProperties';
import { toBranchTabViewModels, toPropertyDetailViewModel } from '../viewmodels/presenters';
import { PgPortalView, type PgPortalViewProps } from './PgPortalView';

function buildBaseProps(): PgPortalViewProps {
  const flagship = SEED_PROPERTIES[0]!;
  const detail = toPropertyDetailViewModel(flagship, SEED_AMENITIES);
  const branches = toBranchTabViewModels(SEED_PROPERTIES.slice(0, 3));

  return {
    status: 'success',
    activeSlug: flagship.slug,
    branches,
    detail,
    filteredRooms: detail.rooms,
    roomsCountLabel: '4 rooms shown',
    roomFilters: [
      { key: 'all', label: 'All Rooms', isActive: true },
      { key: 'available', label: 'Free Beds Only', isActive: false },
      { key: 'ac', label: 'AC Rooms', isActive: false },
    ],
    hasActiveRoomFilter: false,
    isSwitchingBranch: false,
    errorMessageKey: null,
    selectedImageIndex: 0,
    promptAction: null,
    promptTargetLabel: null,
    onSelectBranch: vi.fn(),
    onSelectRoomFilter: vi.fn(),
    onResetRoomFilter: vi.fn(),
    onSelectImage: vi.fn(),
    onTriggerAction: vi.fn(),
    onDismissPrompt: vi.fn(),
    onRetry: vi.fn(),
  };
}

function renderWithProvider(props: PgPortalViewProps) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const repo = new InMemoryPropertyRepository(SEED_PROPERTIES, SEED_AMENITIES, SEED_REVIEWS);
  return render(
    <QueryClientProvider client={client}>
      <RepositoryProvider repositories={createFakeRepositories({ properties: repo })}>
        <PgPortalView {...props} />
      </RepositoryProvider>
    </QueryClientProvider>,
  );
}

describe('PgPortalView', () => {
  it('renders flagship bed availability, individual beds, PG services, and wing tabs', () => {
    const base = buildBaseProps();
    renderWithProvider(base);

    expect(
      screen.getByRole('heading', {
        name: /Shree Swami Samarth Krupa Boys PG — Balewadi High Street/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('101-A')).toBeInTheDocument();
    expect(screen.getByText('Home-Style Maharashtrian Meals')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Girls Wing/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Girls Wing/i }));
    expect(base.onSelectBranch).toHaveBeenCalledWith(
      'shree-swami-samarth-krupa-girls-wing-balewadi',
    );
  });

  it('renders loading, empty filtered room, and error states cleanly', () => {
    const loadingProps: PgPortalViewProps = { ...buildBaseProps(), status: 'loading' };
    const { rerender } = renderWithProvider(loadingProps);
    expect(screen.queryByRole('heading')).toBeNull();

    const emptyRoomsProps: PgPortalViewProps = {
      ...buildBaseProps(),
      filteredRooms: [],
      hasActiveRoomFilter: true,
    };
    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <RepositoryProvider
          repositories={createFakeRepositories({
            properties: new InMemoryPropertyRepository(
              SEED_PROPERTIES,
              SEED_AMENITIES,
              SEED_REVIEWS,
            ),
          })}
        >
          <PgPortalView {...emptyRoomsProps} />
        </RepositoryProvider>
      </QueryClientProvider>,
    );
    expect(screen.getByText('No rooms match this filter')).toBeInTheDocument();

    const errorProps: PgPortalViewProps = {
      ...buildBaseProps(),
      status: 'error',
      errorMessageKey: 'errors.timeout',
    };
    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <RepositoryProvider
          repositories={createFakeRepositories({
            properties: new InMemoryPropertyRepository(
              SEED_PROPERTIES,
              SEED_AMENITIES,
              SEED_REVIEWS,
            ),
          })}
        >
          <PgPortalView {...errorProps} />
        </RepositoryProvider>
      </QueryClientProvider>,
    );
    expect(screen.getByRole('button', { name: 'Retry loading PG' })).toBeInTheDocument();
  });
});
