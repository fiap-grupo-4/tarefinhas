import { createClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import type { Database } from '../database.types';
import { SupabaseEvidenceUploader } from './evidence-uploader';

const bytes = new Uint8Array([255, 216, 255, 217]);

/** Uploads through the real supabase-js and returns the request it would send. */
async function requestFor(data: Blob | Uint8Array): Promise<RequestInit> {
  let sent: RequestInit | undefined;
  const supabase = createClient<Database>('http://supabase.invalid', 'publishable-key', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (_input, init) => {
        sent = init;
        return Response.json({ Key: 'evidence/path' });
      },
    },
  });
  const result = await new SupabaseEvidenceUploader(supabase).upload(
    { path: 'family/child/occurrence/1766000000000.jpg', signedUrl: '', token: 'token' },
    { extension: 'jpg', contentType: 'image/jpeg', data },
  );
  expect(result.success).toBe(true);
  if (!sent) throw new Error('Nothing was uploaded');
  return sent;
}

describe('SupabaseEvidenceUploader cache lifetime', () => {
  it('stores a photo sent as bytes without a cache lifetime', async () => {
    const request = await requestFor(bytes);
    expect(new Headers(request.headers).get('cache-control')).toBe('max-age=0');
  });

  it('stores a photo sent as a blob without a cache lifetime', async () => {
    const request = await requestFor(new Blob([bytes], { type: 'image/jpeg' }));
    expect((request.body as FormData).get('cacheControl')).toBe('0');
  });
});
