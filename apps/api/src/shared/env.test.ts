import { describe, expect, it } from 'vitest';
import { envSchema } from './env';

const production = { NODE_ENV: 'production', PUBLIC_WEB_URL: 'https://app.example' };
const problem = (source: Record<string, string>) =>
  envSchema.safeParse(source).error?.message ?? '';

describe('web origins of the environment', () => {
  // Without a scheme the URL parser answers the origin "null", which sandboxed pages send.
  it.each(['localhost:3000', 'app.example', 'file:///tmp/x', 'null'])('refuses %s', (value) => {
    expect(problem({ PUBLIC_WEB_URL: value })).toContain('PUBLIC_WEB_URL');
    expect(problem({ CORS_ORIGINS: `http://127.0.0.1:3000,${value}` })).toContain('CORS_ORIGINS');
  });

  it('accepts only https in production', () => {
    expect(problem({ ...production, PUBLIC_WEB_URL: 'http://app.example' })).toContain(
      'PUBLIC_WEB_URL',
    );
    expect(problem({ ...production, CORS_ORIGINS: 'http://preview.example' })).toContain(
      'CORS_ORIGINS',
    );
    expect(problem({ ...production, CORS_ORIGINS: ' https://preview.example , ' })).toBe('');
  });

  it('requires the web address in production', () => {
    expect(problem({ NODE_ENV: 'production' })).toContain('PUBLIC_WEB_URL');
  });

  it('falls back to the local web app outside production', () => {
    expect(envSchema.parse({}).PUBLIC_WEB_URL).toBe('http://localhost:3000');
  });
});
