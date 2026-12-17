import { z } from 'zod';

function emptyToUndefined(value: unknown): unknown {
  return typeof value === 'string' && value.trim() === '' ? undefined : value;
}

/**
 * Public environment, validated at module load so a missing variable fails fast
 * rather than producing an undefined URL at runtime.
 *
 * When NEXT_PUBLIC_DATA_DRIVER is `fake`, Supabase credentials are optional so
 * the UI can run completely without a database. When `supabase`, both are
 * required.
 *
 * SUPABASE_SERVICE_ROLE_KEY is deliberately absent. It exists only in edge
 * function environments; ESLint fails the build if it appears under src/.
 */
export const publicEnvSchema = z
  .object({
    NEXT_PUBLIC_DATA_DRIVER: z.preprocess(
      emptyToUndefined,
      z.enum(['supabase', 'fake']).default('supabase'),
    ),
    NEXT_PUBLIC_SUPABASE_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  })
  .superRefine((values, ctx) => {
    if (values.NEXT_PUBLIC_DATA_DRIVER === 'supabase') {
      if (!values.NEXT_PUBLIC_SUPABASE_URL) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['NEXT_PUBLIC_SUPABASE_URL'],
          message: 'NEXT_PUBLIC_SUPABASE_URL is required when NEXT_PUBLIC_DATA_DRIVER is supabase',
        });
      }
      if (!values.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['NEXT_PUBLIC_SUPABASE_ANON_KEY'],
          message:
            'NEXT_PUBLIC_SUPABASE_ANON_KEY is required when NEXT_PUBLIC_DATA_DRIVER is supabase',
        });
      }
    }
  });

export type PublicEnv = z.infer<typeof publicEnvSchema>;

export function parsePublicEnv(input: {
  NEXT_PUBLIC_DATA_DRIVER: string | undefined;
  NEXT_PUBLIC_SUPABASE_URL: string | undefined;
  NEXT_PUBLIC_SUPABASE_ANON_KEY: string | undefined;
}): PublicEnv {
  return publicEnvSchema.parse(input);
}

export const publicEnv: PublicEnv = parsePublicEnv({
  NEXT_PUBLIC_DATA_DRIVER: process.env.NEXT_PUBLIC_DATA_DRIVER,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
});
