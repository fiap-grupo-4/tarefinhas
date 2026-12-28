import { describe, expect, it, vi } from 'vitest';
import { SupabaseFamilyGateway } from '../account';
import type { DbClient } from './client';
import { remoteError } from './errors';

describe('remoteError', () => {
  it.each([
    ['42501', 'FORBIDDEN'],
    ['23503', 'VALIDATION_ERROR'],
    ['23514', 'VALIDATION_ERROR'],
    ['22023', 'VALIDATION_ERROR'],
    ['PT409', 'CONFLICT'],
    ['invalid_credentials', 'INVALID_CREDENTIALS'],
    ['weak_password', 'WEAK_PASSWORD'],
    ['over_email_send_rate_limit', 'RATE_LIMITED'],
    ['over_request_rate_limit', 'RATE_LIMITED'],
    ['session_expired', 'UNAUTHORIZED'],
    ['session_not_found', 'UNAUTHORIZED'],
    ['bad_jwt', 'UNAUTHORIZED'],
    ['PGRST301', 'UNAUTHORIZED'],
    ['PGRST303', 'UNAUTHORIZED'],
    ['same_password', 'SAME_PASSWORD'],
    ['email_address_invalid', 'INVALID_EMAIL'],
  ])('maps %s to %s', (raw, code) => {
    expect(remoteError({ code: raw, message: 'x' }).code).toBe(code);
  });

  it('keeps an unmapped code only in the details', () => {
    expect(remoteError({ code: '23505', message: 'x', details: 'row' })).toEqual({
      code: 'REMOTE_ERROR',
      message: 'x',
      details: { remoteCode: '23505', remoteDetails: 'row' },
    });
  });
});

describe('createFamily', () => {
  it('reports an account that already has a family', async () => {
    const supabase = {
      rpc: vi.fn().mockResolvedValue({ data: null, error: { code: '23505', message: 'x' } }),
    } as unknown as DbClient;
    const result = await new SupabaseFamilyGateway(supabase).createFamily({
      familyName: 'F',
      displayName: 'G',
    });
    expect(result).toMatchObject({ success: false, error: { code: 'FAMILY_ALREADY_EXISTS' } });
  });
});
