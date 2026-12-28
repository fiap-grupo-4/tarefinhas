import { createClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import { SupabaseTaskRepository } from './task-repository';

describe('reading a task before a command writes it', () => {
  it('reports a lost read at once, without repeating it', { timeout: 15000 }, async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () => {
      throw new TypeError('Failed to fetch');
    });
    const supabase = createClient('http://127.0.0.1:1', 'publishable-key', {
      global: { fetch },
    });
    const repository = new SupabaseTaskRepository(supabase);

    const result = await repository.get('9ff244d3-0000-4000-8000-000000000000');

    expect(result.success).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
