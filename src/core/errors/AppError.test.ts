import { describe, expect, it } from 'vitest';
import { AppError, ErrorCode, toAppError } from './index';

describe('AppError', () => {
  it('derives http status and message key from the code', () => {
    const error = new AppError(ErrorCode.BOOKING_NO_BEDS_AVAILABLE);
    expect(error.httpStatus).toBe(409);
    expect(error.messageKey).toBe('errors.BOOKING_NO_BEDS_AVAILABLE');
  });

  it('survives instanceof after transpilation', () => {
    expect(AppError.is(new AppError(ErrorCode.NOT_FOUND))).toBe(true);
    expect(AppError.is(new Error('plain'))).toBe(false);
  });

  it('marks only transient codes retryable', () => {
    expect(new AppError(ErrorCode.TIMEOUT).retryable).toBe(true);
    expect(new AppError(ErrorCode.BOOKING_NO_BEDS_AVAILABLE).retryable).toBe(false);
  });

  it('exposes field errors from a validation error', () => {
    const error = AppError.validation({ move_in_date: ['Must be in the future'] });
    expect(error.fieldErrors).toEqual({ move_in_date: ['Must be in the future'] });
    expect(new AppError(ErrorCode.NOT_FOUND).fieldErrors).toBeUndefined();
  });

  it('serialises to the wire envelope shape', () => {
    const wire = AppError.notFound('Property', 'abc').toWire();
    expect(wire).toEqual({
      code: 'NOT_FOUND',
      message: 'Property not found',
      details: { entity: 'Property', id: 'abc' },
    });
  });
});

describe('toAppError', () => {
  it('passes an AppError through unchanged', () => {
    const original = new AppError(ErrorCode.FORBIDDEN);
    expect(toAppError(original)).toBe(original);
  });

  it('classifies a failed fetch as a network error', () => {
    const result = toAppError(new TypeError('Failed to fetch'));
    expect(result.code).toBe(ErrorCode.NETWORK_UNAVAILABLE);
  });

  it('never leaks a non-Error value', () => {
    const result = toAppError('something went wrong in a driver');
    expect(result).toBeInstanceOf(AppError);
    expect(result.code).toBe(ErrorCode.UNKNOWN);
  });
});
