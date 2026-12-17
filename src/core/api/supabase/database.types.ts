/**
 * Placeholder for generated database types.
 *
 * Milestone 2 replaces this file wholesale with the output of:
 *   supabase gen types typescript --local > src/core/api/supabase/database.types.ts
 *
 * It is committed (not gitignored) so `tsc --noEmit` passes in CI without a
 * running database, and so schema drift shows up as a reviewable diff.
 */
export interface Database {
  public: {
    Tables: Record<string, never>;
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
