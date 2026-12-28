import { describe, expect, it } from 'vitest';
import { createInfrastructure, createMemoryStorage } from './index';

const options = {
  supabaseUrl: 'http://supabase.invalid',
  supabasePublishableKey: 'sb_publishable_test',
  apiUrl: 'http://api.invalid',
};

describe('createInfrastructure', () => {
  it('requires the caller to choose where the device keeps its state', () => {
    // @ts-expect-error `storage` is required: PKCE recovery and child mode must survive a reload.
    const omitted = () => createInfrastructure(options);
    expect(omitted).toBeTypeOf('function');
    expect(
      createInfrastructure({ ...options, storage: createMemoryStorage() }).ports,
    ).toBeDefined();
  });
});
