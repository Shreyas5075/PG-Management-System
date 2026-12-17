import { ERROR_HTTP_STATUS, ERROR_MESSAGE_KEY, ErrorCode, isRetryable } from './codes';

/** Per-field validation detail, keyed by dotted field path. */
export type FieldErrors = Record<string, string[]>;

export interface AppErrorOptions {
  /** Developer-facing message. Never rendered to a user. */
  readonly message?: string;
  /** Structured extras: field errors, gateway refs, retry-after seconds. */
  readonly details?: Readonly<Record<string, unknown>>;
  /** The original thrown value, preserved for logging only. */
  readonly cause?: unknown;
}

/**
 * The single error type in the application.
 *
 * Repositories catch whatever the data source throws and re-throw an AppError.
 * ViewModels catch AppError and expose `{ code, messageKey }` to Views. A View
 * never sees anything else, which is what makes error copy translatable and
 * error handling testable.
 */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly details?: Readonly<Record<string, unknown>>;
  readonly httpStatus: number;
  readonly messageKey: string;

  constructor(code: ErrorCode, options: AppErrorOptions = {}) {
    super(options.message ?? code, { cause: options.cause });
    this.name = 'AppError';
    this.code = code;
    this.details = options.details;
    this.httpStatus = ERROR_HTTP_STATUS[code];
    this.messageKey = ERROR_MESSAGE_KEY[code];

    // Preserve the prototype chain when targeting ES5-ish output.
    Object.setPrototypeOf(this, AppError.prototype);
  }

  get retryable(): boolean {
    return isRetryable(this.code);
  }

  /** Field errors, when this is a VALIDATION_FAILED raised from a Zod issue set. */
  get fieldErrors(): FieldErrors | undefined {
    const fields = this.details?.fields;
    return isFieldErrors(fields) ? fields : undefined;
  }

  /** Shape sent over the wire in the `{ data, meta, error }` envelope. */
  toWire(): { code: ErrorCode; message: string; details?: Record<string, unknown> } {
    return {
      code: this.code,
      message: this.message,
      ...(this.details ? { details: { ...this.details } } : {}),
    };
  }

  static is(value: unknown): value is AppError {
    return value instanceof AppError;
  }

  /** Convenience constructors for the codes raised most often. */
  static notFound(entity: string, id?: string): AppError {
    return new AppError(ErrorCode.NOT_FOUND, {
      message: `${entity} not found`,
      details: id ? { entity, id } : { entity },
    });
  }

  static forbidden(reason: string): AppError {
    return new AppError(ErrorCode.FORBIDDEN, { message: reason });
  }

  static validation(fields: FieldErrors, message = 'Validation failed'): AppError {
    return new AppError(ErrorCode.VALIDATION_FAILED, { message, details: { fields } });
  }

  static notImplemented(what: string): AppError {
    return new AppError(ErrorCode.NOT_IMPLEMENTED, { message: `${what} is not implemented yet` });
  }
}

function isFieldErrors(value: unknown): value is FieldErrors {
  if (typeof value !== 'object' || value === null) return false;
  return Object.values(value).every(
    (entry) => Array.isArray(entry) && entry.every((item) => typeof item === 'string'),
  );
}

/**
 * Last-resort funnel. Anything that escapes a typed mapper still becomes an
 * AppError rather than leaking a driver-specific object into the UI.
 */
export function toAppError(thrown: unknown): AppError {
  if (AppError.is(thrown)) return thrown;

  if (thrown instanceof DOMException && thrown.name === 'AbortError') {
    return new AppError(ErrorCode.TIMEOUT, { message: 'Request aborted', cause: thrown });
  }

  if (thrown instanceof TypeError && /fetch/i.test(thrown.message)) {
    return new AppError(ErrorCode.NETWORK_UNAVAILABLE, {
      message: 'Network request failed',
      cause: thrown,
    });
  }

  return new AppError(ErrorCode.UNKNOWN, {
    message: thrown instanceof Error ? thrown.message : 'Unexpected error',
    cause: thrown,
  });
}
