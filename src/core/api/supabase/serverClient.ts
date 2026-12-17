import 'server-only';

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { AppError, ErrorCode } from '@/core/errors';
import { publicEnv } from './env';
import type { Database } from './database.types';
import type { AppSupabaseClient } from './types';

/**
 * Server-side client bound to the request's cookie jar. Used by Server
 * Components, route handlers and proxy.ts so the session survives SSR.
 *
 * Still the anon key: RLS is the authorisation boundary.
 */
export async function getServerSupabase(): Promise<AppSupabaseClient> {
  if (!publicEnv.NEXT_PUBLIC_SUPABASE_URL || !publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    throw new AppError(ErrorCode.UNKNOWN, {
      message: 'Supabase server client requested without NEXT_PUBLIC_SUPABASE_* configuration',
    });
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      auth: { flowType: 'pkce' },
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (toSet) => {
          try {
            for (const { name, value, options } of toSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server Components cannot set cookies; proxy.ts refreshes sessions.
          }
        },
      },
    },
  );
}
