import { describe, expect, it } from 'vitest';
import type { AppSupabaseClient } from '@/core/api/supabase/types';
import { AppError, ErrorCode } from '@/core/errors';
import { InMemoryPropertyRepository } from '@/features/properties/repositories/InMemoryPropertyRepository';
import { SupabasePropertyRepository } from '@/features/properties/repositories/SupabasePropertyRepository';
import {
  createFakeRepositories,
  createRepositories,
  createSeededFakeRepositories,
} from './container';

describe('createFakeRepositories', () => {
  it('provides a working default for every repository', async () => {
    const repositories = createFakeRepositories();
    await expect(repositories.properties.search({})).resolves.toEqual({
      items: [],
      nextCursor: null,
      hasMore: false,
    });
  });

  it('lets a test replace one repository without constructing the rest', () => {
    const seeded = new InMemoryPropertyRepository();
    const repositories = createFakeRepositories({ properties: seeded });
    expect(repositories.properties).toBe(seeded);
  });

  it('provides seeded Pune and Mumbai PGs in createSeededFakeRepositories', async () => {
    const repositories = createSeededFakeRepositories();
    const page = await repositories.properties.search({ limit: 20 });
    expect(page.items).toHaveLength(10);
  });

  it('wires SupabasePropertyRepository in createRepositories', () => {
    const stub = {} as unknown as AppSupabaseClient;
    const repositories = createRepositories(stub);
    expect(repositories.properties).toBeInstanceOf(SupabasePropertyRepository);
  });
});

describe('InMemoryPropertyRepository', () => {
  it('rejects with a typed AppError when a property is missing', async () => {
    const repository = new InMemoryPropertyRepository();
    await expect(repository.getById('missing')).rejects.toSatisfy(
      (error: unknown) => AppError.is(error) && error.code === ErrorCode.NOT_FOUND,
    );
  });
});
