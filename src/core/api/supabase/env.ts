import { z } from 'zod';

/**
 * Public environment, validated at module load so a missing variable fails the
 * build rather than producing an undefined URL at runtime.
 *
 * SUPABASE_SERVICE_ROLE_KEY is deliberately absent. It exists only in edge
 * function environments (Section 6); the ESLint config fails the build if the
 * identifier appears anywhere under src/.
 */
const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
});

export const publicEnv = publicEnvSchema.parse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
});
