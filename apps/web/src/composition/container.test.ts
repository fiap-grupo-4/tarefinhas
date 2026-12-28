import { describe, expect, it } from 'vitest';
import { readConfiguration } from './container';

const environment = {
  supabaseUrl: 'http://127.0.0.1:54321',
  supabasePublishableKey: 'key',
  apiUrl: 'http://127.0.0.1:3333',
};

describe('readConfiguration', () => {
  it('accepts a complete environment', () => {
    expect(readConfiguration(environment)).toEqual(environment);
  });

  it.each([
    ['supabaseUrl', 'NEXT_PUBLIC_SUPABASE_URL'],
    ['supabasePublishableKey', 'NEXT_PUBLIC_SUPABASE_ANON_KEY'],
    ['apiUrl', 'NEXT_PUBLIC_API_URL'],
  ])('names the missing variable of %s', (field, variable) => {
    expect(() => readConfiguration({ ...environment, [field]: undefined })).toThrow(variable);
  });
});
