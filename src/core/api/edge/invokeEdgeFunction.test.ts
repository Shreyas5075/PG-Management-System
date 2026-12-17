import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { AppError, ErrorCode } from '@/core/errors';
import { invokeEdgeFunction } from './invokeEdgeFunction';

describe('invokeEdgeFunction', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const schema = z.object({ ok: z.boolean() });

  it('unwraps envelope data and meta when request succeeds', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ data: { ok: true }, meta: { has_more: false } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const result = await invokeEdgeFunction('http://127.0.0.1:54321', 'tok-1', {
      path: 'properties/search',
      method: 'POST',
      query: { tags: ['wifi', 'food'], empty: undefined },
      body: { ping: 1 },
      idempotencyKey: 'idem-1',
      schema,
    });

    expect(result.data).toEqual({ ok: true });
    expect(result.meta?.has_more).toBe(false);
  });

  it('throws AppError.UNKNOWN on malformed JSON or HTTP failure without envelope', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('not json', { status: 502 }));
    await expect(
      invokeEdgeFunction('http://127.0.0.1:54321', null, { path: 'x', schema }),
    ).rejects.toSatisfy((e: unknown) => AppError.is(e) && e.code === ErrorCode.UNKNOWN);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ data: null }), { status: 500 }),
    );
    await expect(
      invokeEdgeFunction('http://127.0.0.1:54321', null, { path: 'x', schema }),
    ).rejects.toSatisfy((e: unknown) => AppError.is(e) && e.code === ErrorCode.UNKNOWN);
  });

  it('throws AppError.UNKNOWN when response data fails Zod schema', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ data: { ok: 'nope' } }), { status: 200 }),
    );

    await expect(
      invokeEdgeFunction('http://127.0.0.1:54321', null, { path: 'x', schema }),
    ).rejects.toSatisfy((e: unknown) => AppError.is(e) && e.code === ErrorCode.UNKNOWN);
  });

  it('maps fetch rejection through toAppError', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(
      invokeEdgeFunction('http://127.0.0.1:54321', null, { path: 'x', schema }),
    ).rejects.toSatisfy((e: unknown) => AppError.is(e) && e.code === ErrorCode.NETWORK_UNAVAILABLE);
  });
});
