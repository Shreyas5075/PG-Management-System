import { describe, expect, it } from 'vitest';
import { parsePublicEnv } from './env';

describe('parsePublicEnv', () => {
  it('allows missing supabase credentials when driver is fake', () => {
    expect(
      parsePublicEnv({
        NEXT_PUBLIC_DATA_DRIVER: 'fake',
        NEXT_PUBLIC_SUPABASE_URL: undefined,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined,
      }),
    ).toEqual({
      NEXT_PUBLIC_DATA_DRIVER: 'fake',
      NEXT_PUBLIC_SUPABASE_URL: undefined,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined,
    });
  });

  it('rejects missing supabase credentials when driver defaults to supabase', () => {
    expect(() =>
      parsePublicEnv({
        NEXT_PUBLIC_DATA_DRIVER: undefined,
        NEXT_PUBLIC_SUPABASE_URL: '',
        NEXT_PUBLIC_SUPABASE_ANON_KEY: '',
      }),
    ).toThrow();
  });

  it('accepts valid supabase configuration', () => {
    expect(
      parsePublicEnv({
        NEXT_PUBLIC_DATA_DRIVER: 'supabase',
        NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
        NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-key',
      }),
    ).toEqual({
      NEXT_PUBLIC_DATA_DRIVER: 'supabase',
      NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-key',
    });
  });
});
