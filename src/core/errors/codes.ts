/**
 * Stable, machine-readable error codes.
 *
 * These are a public contract: they cross the wire in the `{ error: { code } }`
 * envelope, they are matched on by the client to select user-facing copy, and
 * they are asserted on in tests. Renaming one is a breaking change. Adding one
 * is not.
 *
 * Raw Postgres / gateway / network error strings must never reach a View. Every
 * such error is mapped to a code here at the repository or edge boundary.
 */
export const ErrorCode = {
  // --- auth -------------------------------------------------------------
  AUTH_SESSION_EXPIRED: 'AUTH_SESSION_EXPIRED',
  AUTH_SIGN_IN_CANCELLED: 'AUTH_SIGN_IN_CANCELLED',
  AUTH_PROVIDER_ALREADY_LINKED: 'AUTH_PROVIDER_ALREADY_LINKED',
  AUTH_REFRESH_FAILED: 'AUTH_REFRESH_FAILED',
  AUTH_ONBOARDING_INCOMPLETE: 'AUTH_ONBOARDING_INCOMPLETE',

  // --- authorisation ----------------------------------------------------
  FORBIDDEN: 'FORBIDDEN',
  ROLE_REQUIRED: 'ROLE_REQUIRED',
  OWNER_NOT_VERIFIED: 'OWNER_NOT_VERIFIED',

  // --- validation -------------------------------------------------------
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  INVALID_CURSOR: 'INVALID_CURSOR',

  // --- resources --------------------------------------------------------
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',

  // --- bookings ---------------------------------------------------------
  BOOKING_NO_BEDS_AVAILABLE: 'BOOKING_NO_BEDS_AVAILABLE',
  BOOKING_INVALID_TRANSITION: 'BOOKING_INVALID_TRANSITION',
  BOOKING_MOVE_IN_DATE_IN_PAST: 'BOOKING_MOVE_IN_DATE_IN_PAST',
  BOOKING_DUPLICATE_REQUEST: 'BOOKING_DUPLICATE_REQUEST',

  // --- payments ---------------------------------------------------------
  PAYMENT_GATEWAY_UNAVAILABLE: 'PAYMENT_GATEWAY_UNAVAILABLE',
  PAYMENT_SIGNATURE_INVALID: 'PAYMENT_SIGNATURE_INVALID',
  PAYMENT_ALREADY_SETTLED: 'PAYMENT_ALREADY_SETTLED',

  // --- reviews ----------------------------------------------------------
  REVIEW_STAY_NOT_COMPLETED: 'REVIEW_STAY_NOT_COMPLETED',
  REVIEW_ALREADY_SUBMITTED: 'REVIEW_ALREADY_SUBMITTED',

  // --- media ------------------------------------------------------------
  MEDIA_TYPE_UNSUPPORTED: 'MEDIA_TYPE_UNSUPPORTED',
  MEDIA_TOO_LARGE: 'MEDIA_TOO_LARGE',

  // --- transport / infrastructure --------------------------------------
  RATE_LIMITED: 'RATE_LIMITED',
  NETWORK_UNAVAILABLE: 'NETWORK_UNAVAILABLE',
  TIMEOUT: 'TIMEOUT',
  UNKNOWN: 'UNKNOWN',
  NOT_IMPLEMENTED: 'NOT_IMPLEMENTED',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

/**
 * Default HTTP status per code, used by edge functions when serialising an
 * AppError. Kept beside the codes so a new code cannot be added without
 * deciding what it means on the wire.
 */
export const ERROR_HTTP_STATUS: Record<ErrorCode, number> = {
  AUTH_SESSION_EXPIRED: 401,
  AUTH_SIGN_IN_CANCELLED: 401,
  AUTH_PROVIDER_ALREADY_LINKED: 409,
  AUTH_REFRESH_FAILED: 401,
  AUTH_ONBOARDING_INCOMPLETE: 403,

  FORBIDDEN: 403,
  ROLE_REQUIRED: 403,
  OWNER_NOT_VERIFIED: 403,

  VALIDATION_FAILED: 422,
  INVALID_CURSOR: 400,

  NOT_FOUND: 404,
  CONFLICT: 409,

  BOOKING_NO_BEDS_AVAILABLE: 409,
  BOOKING_INVALID_TRANSITION: 409,
  BOOKING_MOVE_IN_DATE_IN_PAST: 422,
  BOOKING_DUPLICATE_REQUEST: 409,

  PAYMENT_GATEWAY_UNAVAILABLE: 502,
  PAYMENT_SIGNATURE_INVALID: 400,
  PAYMENT_ALREADY_SETTLED: 409,

  REVIEW_STAY_NOT_COMPLETED: 403,
  REVIEW_ALREADY_SUBMITTED: 409,

  MEDIA_TYPE_UNSUPPORTED: 415,
  MEDIA_TOO_LARGE: 413,

  RATE_LIMITED: 429,
  NETWORK_UNAVAILABLE: 503,
  TIMEOUT: 504,
  UNKNOWN: 500,
  NOT_IMPLEMENTED: 501,
};

/**
 * Translation keys, not copy. Section 10 requires no hardcoded user-facing
 * strings; the client resolves these through its `t()` function.
 */
export const ERROR_MESSAGE_KEY: Record<ErrorCode, string> = Object.fromEntries(
  Object.values(ErrorCode).map((code) => [code, `errors.${code}`]),
) as Record<ErrorCode, string>;

/**
 * Codes worth retrying without user intervention. Consumed by the TanStack
 * Query default retry predicate so retry policy lives with the taxonomy rather
 * than being re-invented per query.
 */
const RETRYABLE = new Set<ErrorCode>([
  ErrorCode.NETWORK_UNAVAILABLE,
  ErrorCode.TIMEOUT,
  ErrorCode.PAYMENT_GATEWAY_UNAVAILABLE,
]);

export function isRetryable(code: ErrorCode): boolean {
  return RETRYABLE.has(code);
}
