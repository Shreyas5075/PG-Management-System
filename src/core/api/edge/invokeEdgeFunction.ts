import type { z } from 'zod';
import { AppError, ErrorCode, toAppError } from '@/core/errors';
import type { ApiEnvelope } from '../envelope';

export interface InvokeOptions<TOut> {
  /** Path after `/functions/v1/api/v1/`, e.g. `properties/search`. */
  path: string;
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  query?: Record<string, string | number | boolean | undefined | (string | number)[]>;
  body?: unknown;
  /** Zod schema for the `data` field. Parsing here is what makes the DTO trustworthy. */
  schema: z.ZodType<TOut>;
  /** Section 8: booking and payment creation must be replay-safe. */
  idempotencyKey?: string;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

export interface EdgeResult<T> {
  data: T;
  meta: ApiEnvelope<T>['meta'];
}

/**
 * The only place the application talks to an edge function.
 *
 * Responsibilities: build the URL, attach the caller's access token, unwrap the
 * `{ data, meta, error }` envelope, and convert every failure mode into an
 * AppError. Callers get `{ data, meta }` or a throw — never a status code.
 */
export async function invokeEdgeFunction<TOut>(
  baseUrl: string,
  accessToken: string | null,
  options: InvokeOptions<TOut>,
): Promise<EdgeResult<TOut>> {
  const url = buildUrl(baseUrl, options.path, options.query);

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? 'GET',
      headers: {
        'content-type': 'application/json',
        ...options.headers,
        ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
        ...(options.idempotencyKey ? { 'idempotency-key': options.idempotencyKey } : {}),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal ?? null,
    });
  } catch (cause) {
    throw toAppError(cause);
  }

  let envelope: ApiEnvelope<unknown>;
  try {
    envelope = (await response.json()) as ApiEnvelope<unknown>;
  } catch (cause) {
    throw new AppError(ErrorCode.UNKNOWN, {
      message: `Malformed response from ${options.path} (${response.status})`,
      cause,
    });
  }

  if (envelope.error) {
    throw new AppError(envelope.error.code, {
      message: envelope.error.message,
      details: envelope.error.details,
    });
  }

  if (!response.ok) {
    // An error status without an envelope means something upstream of our
    // handler failed — a gateway, a cold start, a CORS rejection.
    throw new AppError(ErrorCode.UNKNOWN, {
      message: `${options.path} failed with status ${response.status}`,
    });
  }

  const parsed = options.schema.safeParse(envelope.data);
  if (!parsed.success) {
    // A contract violation, not user error: the server sent a shape we do not
    // recognise. Surfaced as UNKNOWN so no misleading copy reaches the user,
    // but the issues are attached for Sentry.
    throw new AppError(ErrorCode.UNKNOWN, {
      message: `Response from ${options.path} failed schema validation`,
      details: { issues: parsed.error.issues },
    });
  }

  return { data: parsed.data, meta: envelope.meta };
}

function buildUrl(baseUrl: string, path: string, query: InvokeOptions<unknown>['query']): string {
  const url = new URL(`${baseUrl.replace(/\/$/, '')}/functions/v1/api/v1/${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const item of value) url.searchParams.append(key, String(item));
    } else {
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}
