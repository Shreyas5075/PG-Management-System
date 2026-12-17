import { AppError, ErrorCode, toAppError } from '@/core/errors';

/**
 * Structural shape of a PostgREST error. Typed locally rather than imported so
 * this mapper also handles errors surfaced by the Auth and Storage clients,
 * which are close but not identical.
 */
interface PostgrestLikeError {
  code?: string;
  message?: string;
  details?: string | null;
  hint?: string | null;
  status?: number;
}

function isPostgrestLike(value: unknown): value is PostgrestLikeError {
  return typeof value === 'object' && value !== null && ('message' in value || 'code' in value);
}

/**
 * SQLSTATE and PostgREST codes we care about. Everything else collapses to
 * UNKNOWN, deliberately — an unmapped database error must not leak its message
 * to a user (Section 8), and a silent passthrough would let it.
 *
 * Custom SQLSTATEs raised by our own Postgres functions live in the P0xxx range
 * and are mapped explicitly; see supabase/migrations for where they are raised.
 */
const SQLSTATE_MAP: Record<string, ErrorCode> = {
  '23503': ErrorCode.NOT_FOUND, // foreign_key_violation — parent row gone
  '23505': ErrorCode.CONFLICT, // unique_violation
  '23514': ErrorCode.VALIDATION_FAILED, // check_violation (e.g. available_beds bounds)
  '42501': ErrorCode.FORBIDDEN, // insufficient_privilege — an RLS denial
  PGRST116: ErrorCode.NOT_FOUND, // .single() matched zero rows
  PGRST301: ErrorCode.AUTH_SESSION_EXPIRED, // JWT expired
};

/** Raised by our own PL/pgSQL with `RAISE EXCEPTION ... USING ERRCODE`. */
const CUSTOM_SQLSTATE_MAP: Record<string, ErrorCode> = {
  P0001: ErrorCode.CONFLICT, // raise_exception, refined by the caller
  P0100: ErrorCode.BOOKING_NO_BEDS_AVAILABLE,
  P0101: ErrorCode.BOOKING_INVALID_TRANSITION,
  P0102: ErrorCode.REVIEW_STAY_NOT_COMPLETED,
  P0103: ErrorCode.PAYMENT_ALREADY_SETTLED,
  P0104: ErrorCode.INVALID_CURSOR,
};

/**
 * Convert anything thrown or returned by the Supabase client into an AppError.
 * Repositories call this in exactly one place each; nothing above this file
 * should ever inspect a `code` string.
 */
export function mapSupabaseError(thrown: unknown): AppError {
  if (AppError.is(thrown)) return thrown;
  if (!isPostgrestLike(thrown)) return toAppError(thrown);

  const raw = thrown.code;
  const code =
    (raw ? (CUSTOM_SQLSTATE_MAP[raw] ?? SQLSTATE_MAP[raw]) : undefined) ??
    mapByStatus(thrown.status);

  return new AppError(code, {
    // Developer-facing only. The client renders `messageKey`, not this.
    message: thrown.message ?? 'Supabase request failed',
    details: raw ? { sqlstate: raw } : undefined,
    cause: thrown,
  });
}

function mapByStatus(status: number | undefined): ErrorCode {
  switch (status) {
    case 401:
      return ErrorCode.AUTH_SESSION_EXPIRED;
    case 403:
      return ErrorCode.FORBIDDEN;
    case 404:
      return ErrorCode.NOT_FOUND;
    case 409:
      return ErrorCode.CONFLICT;
    case 429:
      return ErrorCode.RATE_LIMITED;
    case 503:
      return ErrorCode.NETWORK_UNAVAILABLE;
    case 504:
      return ErrorCode.TIMEOUT;
    default:
      return ErrorCode.UNKNOWN;
  }
}
