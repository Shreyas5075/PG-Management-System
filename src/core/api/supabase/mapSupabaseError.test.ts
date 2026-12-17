import { describe, expect, it } from 'vitest';
import { AppError, ErrorCode } from '@/core/errors';
import { mapSupabaseError } from './mapSupabaseError';

describe('mapSupabaseError', () => {
  it('passes an AppError through unchanged', () => {
    const err = AppError.forbidden('denied');
    expect(mapSupabaseError(err)).toBe(err);
  });

  it('maps SQLSTATE and custom P0xxx codes accurately', () => {
    expect(mapSupabaseError({ code: 'P0100', message: 'full' }).code).toBe(
      ErrorCode.BOOKING_NO_BEDS_AVAILABLE,
    );
    expect(mapSupabaseError({ code: 'P0104', message: 'bad cursor' }).code).toBe(
      ErrorCode.INVALID_CURSOR,
    );
    expect(mapSupabaseError({ code: '42501', message: 'rls' }).code).toBe(ErrorCode.FORBIDDEN);
    expect(mapSupabaseError({ code: '23505', message: 'dup' }).code).toBe(ErrorCode.CONFLICT);
  });

  it('maps HTTP status codes when SQLSTATE is absent', () => {
    expect(mapSupabaseError({ status: 401, message: 'unauth' }).code).toBe(
      ErrorCode.AUTH_SESSION_EXPIRED,
    );
    expect(mapSupabaseError({ status: 403, message: 'forbidden' }).code).toBe(ErrorCode.FORBIDDEN);
    expect(mapSupabaseError({ status: 404, message: 'missing' }).code).toBe(ErrorCode.NOT_FOUND);
    expect(mapSupabaseError({ status: 409, message: 'conflict' }).code).toBe(ErrorCode.CONFLICT);
    expect(mapSupabaseError({ status: 429, message: 'rate' }).code).toBe(ErrorCode.RATE_LIMITED);
    expect(mapSupabaseError({ status: 503, message: 'down' }).code).toBe(
      ErrorCode.NETWORK_UNAVAILABLE,
    );
    expect(mapSupabaseError({ status: 504, message: 'timeout' }).code).toBe(ErrorCode.TIMEOUT);
    expect(mapSupabaseError({ status: 500, message: 'err' }).code).toBe(ErrorCode.UNKNOWN);
  });

  it('falls back to toAppError for non-PostgREST values', () => {
    expect(mapSupabaseError('raw string').code).toBe(ErrorCode.UNKNOWN);
  });
});
