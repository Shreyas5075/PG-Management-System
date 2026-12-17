import 'server-only';

import { publicEnv } from '@/core/api/supabase/env';
import { getServerSupabase } from '@/core/api/supabase/serverClient';
import { createRepositories, createSeededFakeRepositories, type Repositories } from './container';

/**
 * Server-side repository factory for RSC routes. Picks fake vs Supabase from
 * NEXT_PUBLIC_DATA_DRIVER so SSR property detail works identically in both modes.
 */
export async function getServerRepositories(): Promise<Repositories> {
  if (publicEnv.NEXT_PUBLIC_DATA_DRIVER === 'fake') {
    return createSeededFakeRepositories();
  }
  const supabase = await getServerSupabase();
  return createRepositories(supabase);
}
