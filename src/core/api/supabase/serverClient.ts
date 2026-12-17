import 'server-only';

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { publicEnv } from './env';
import type { Database } from './database.types';
import type { AppSupabaseClient } from './types';

/**
 * Server-side client bound to the request's cookie jar. Used by Server
 * Components, route handlers and proxy.ts so the session survives SSR.
 *
 * Still the anon key: RLS is the authorisation boundary, and running server
 * code with the service role would quietly bypass every policy in Section 6.
 */
export async function getServerSupabase(): Promise<AppSupabaseClient> {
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
            // Server Components cannot set cookies. proxy.ts refreshes the
            // session instead; swallowing here is the documented pattern.
          }
        },
      },
    },
  );
}
