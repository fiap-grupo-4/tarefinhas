import { describe, expect, it } from 'vitest';
import { apiCallVoid, createApiClient } from './client';

function clientAnswering(response: () => Response) {
  return createApiClient({
    baseUrl: 'http://api.test',
    getAccessToken: () => undefined,
    fetch: async () => response(),
  });
}

describe('apiCallVoid', () => {
  it('succeeds on a 204 without a body', async () => {
    const client = clientAnswering(() => new Response(null, { status: 204 }));
    const result = await apiCallVoid(
      client.DELETE('/invites/{inviteId}/cancel' as never, {} as never),
    );
    expect(result).toEqual({ success: true, data: undefined });
  });

  it('fails on an error status, even without a body', async () => {
    const client = clientAnswering(
      () => new Response(null, { status: 403, headers: { 'Content-Length': '0' } }),
    );
    const result = await apiCallVoid(client.DELETE('/family' as never, {} as never));
    expect(result).toMatchObject({ success: false, error: { code: 'FORBIDDEN' } });
  });
});
