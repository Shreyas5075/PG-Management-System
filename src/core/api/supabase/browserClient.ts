'use client';

import { createBrowserClient } from '@supabase/ssr';
import { AppError, ErrorCode } from '@/core/errors';
import { publicEnv } from './env';
import type { Database } from './database.types';
import type { AppSupabaseClient } from './types';

let client: AppSupabaseClient | undefined;

/**
 * Browser-side Supabase client. PKCE flow with cookie storage — no hand-rolled
 * localStorage token handling.
 *
 * Memoised because @supabase/ssr registers auth listeners per instance and
 * duplicate instances cause duplicate refresh attempts.
 */
export function getBrowserSupabase(): AppSupabaseClient {
  if (!publicEnv.NEXT_PUBLIC_SUPABASE_URL || !publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    throw new AppError(ErrorCode.UNKNOWN, {
      message: 'Supabase browser client requested without NEXT_PUBLIC_SUPABASE_* configuration',
    });
  }

  client ??= createBrowserClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { flowType: 'pkce', autoRefreshToken: true, detectSessionInUrl: true } },
  );
  return client;
}
