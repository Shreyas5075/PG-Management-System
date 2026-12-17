import type { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

/**
 * The client type, derived from the factory rather than hand-written.
 *
 * `SupabaseClient`'s generic arity has changed across driver releases; naming
 * it directly means every version bump breaks compilation in files that never
 * asked to know about the driver. Deriving it makes that class of break
 * impossible.
 */
export type AppSupabaseClient = ReturnType<typeof createClient<Database>>;

export type { Session, User } from '@supabase/supabase-js';
