import type { ErrorCode } from '@/core/errors';

/**
 * Section 8: every API response is `{ data, meta, error }`. Never a bare array.
 * Declared here rather than in a feature so edge functions and repositories
 * agree on one shape.
 */
export interface ApiEnvelope<T> {
  data: T | null;
  meta?: ApiMeta;
  error?: { code: ErrorCode; message: string; details?: Record<string, unknown> };
}

export interface ApiMeta {
  /** Keyset cursor for the next page. Absent on the last page. */
  next_cursor?: string | null;
  has_more?: boolean;
  /** Offset-paginated admin tables only. Search must not use this. */
  total?: number;
  [key: string]: unknown;
}

/** What repositories return for any list read. */
export interface Page<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export function emptyPage<T>(): Page<T> {
  return { items: [], nextCursor: null, hasMore: false };
}
