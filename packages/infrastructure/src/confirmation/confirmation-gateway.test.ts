import { createClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import type { ApiClient } from '../api-client';
import type { Database } from '../database.types';
import { HybridConfirmationGateway } from './confirmation-gateway';

const baseUrl = 'http://supabase.invalid';
const folder = 'family-1/child-1/occurrence-1';
const safePath = `${folder}/1766000000000.jpg`;

/** Runs the queue over the real supabase-js, recording every storage request that leaves it. */
async function readQueue(evidencePaths: (string | null)[]) {
  const signedPaths: string[] = [];
  const supabase = createClient<Database>(baseUrl, 'publishable-key', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (input) => {
        const { pathname } = new URL(input instanceof Request ? input.url : input);
        if (pathname === '/rest/v1/confirmation_queue') {
          return Response.json(
            evidencePaths.map((evidence_path, index) => ({
              occurrence_id: `occurrence-${index}`,
              evidence_path,
            })),
          );
        }
        signedPaths.push(pathname);
        return Response.json({ signedURL: `${pathname.replace('/storage/v1', '')}?token=t` });
      },
    },
  });
  const queue = await new HybridConfirmationGateway(supabase, {} as ApiClient).queue();
  if (!queue.success) throw new Error(queue.error.message);
  return { items: queue.data, signedPaths };
}

describe('HybridConfirmationGateway evidence', () => {
  it.each([
    ['parent segments', `${folder}/../../child-2/occurrence-2/1766000000000.jpg`],
    ['parent segments out of the bucket', `${folder}/${'../'.repeat(8)}auth/v1/logout`],
    ['a dot segment', `${folder}/./1766000000000.jpg`],
    ['a percent sign', `${folder}/%2e%2e/1766000000000.jpg`],
    ['a question mark', `${safePath}?download=1.jpg`],
    ['a hash', `${safePath}#1.jpg`],
    ['a backslash', `${folder}/..\\1766000000000.jpg`],
    ['a control character', `${folder}/.\t./1766000000000.jpg`],
    ['an empty segment', `${folder}//1766000000000.jpg`],
  ])('never signs a stored path with %s', async (_name, evidencePath) => {
    const { items, signedPaths } = await readQueue([evidencePath]);
    expect(signedPaths).toEqual([]);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ evidenceUnavailable: true });
    expect(items[0]?.evidenceUrl).toBeUndefined();
  });

  it('keeps the rest of the queue when one row has an unsafe path', async () => {
    const { items, signedPaths } = await readQueue([safePath, `${folder}/../x.jpg`, null]);
    expect(signedPaths).toEqual([`/storage/v1/object/sign/evidence/${safePath}`]);
    expect(items.map((item) => [item.occurrenceId, item.evidenceUnavailable])).toEqual([
      ['occurrence-0', undefined],
      ['occurrence-1', true],
      ['occurrence-2', undefined],
    ]);
    expect(items[0]?.evidenceUrl).toBe(
      `${baseUrl}/storage/v1/object/sign/evidence/${safePath}?token=t`,
    );
  });
});
