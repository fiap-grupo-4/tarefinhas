import { describe, expect, it } from 'vitest';
import {
  acceptInvite,
  cancelInvite,
  createFamily,
  createGuardian,
  createInvite,
  ensureGuardianCanLeave,
  ensurePinNotLocked,
  generatePairingCode,
  inviteStatus,
  isPairingCodeFormat,
  pairingCodeExpiry,
  redeemPairingCode,
  registerPinAttempt,
  validateGuardianPin,
} from '.';

const ids = {
  family: '018f0b7e-6f6b-7c66-9a7f-0a1a0a45f101',
  guardian: '018f0b7e-6f6b-7c66-9a7f-0a1a0a45f102',
  user: '018f0b7e-6f6b-7c66-9a7f-0a1a0a45f103',
  child: '018f0b7e-6f6b-7c66-9a7f-0a1a0a45f104',
};
const now = new Date('2026-12-16T12:00:00.000Z');

describe('Family and guardian', () => {
  it('applies the default timezone', () => {
    expect(createFamily({ id: ids.family, name: 'Silva' })).toMatchObject({
      success: true,
      data: { timezone: 'America/Sao_Paulo' },
    });
  });

  it('rejects an empty family name', () => {
    expect(createFamily({ id: ids.family, name: ' ' })).toMatchObject({
      success: false,
      error: { code: 'INVALID_FAMILY' },
    });
  });

  it('validates the digest time of a guardian', () => {
    const guardian = {
      id: ids.guardian,
      familyId: ids.family,
      authUserId: ids.user,
      displayName: 'Ana',
    };
    expect(createGuardian({ ...guardian, digestTime: '19:00' }).success).toBe(true);
    expect(createGuardian({ ...guardian, digestTime: '25:00' })).toMatchObject({
      success: false,
      error: { code: 'INVALID_GUARDIAN' },
    });
  });
});

describe('Guardian PIN (RN-07)', () => {
  it.each(['1234', '0000'])('accepts %s', (pin) => {
    expect(validateGuardianPin(pin).success).toBe(true);
  });

  it.each(['123', '12345', 'abcd', ''])('rejects %s', (pin) => {
    expect(validateGuardianPin(pin)).toMatchObject({
      success: false,
      error: { code: 'INVALID_PIN' },
    });
  });

  it('locks after the maximum attempts and resets on success', () => {
    let state = { failedAttempts: 0 } as Parameters<typeof registerPinAttempt>[0];
    for (let attempt = 0; attempt < 5; attempt += 1) state = registerPinAttempt(state, false, now);
    expect(ensurePinNotLocked(state, now)).toMatchObject({
      success: false,
      error: { code: 'PIN_ATTEMPTS_EXCEEDED' },
    });
    expect(ensurePinNotLocked(state, new Date(now.getTime() + 16 * 60_000)).success).toBe(true);
    expect(registerPinAttempt({ failedAttempts: 3 }, true, now)).toEqual({ failedAttempts: 0 });
  });
});

describe('Invites (RN-04)', () => {
  const invite = createInvite({ id: 'invite', familyId: ids.family, createdBy: ids.guardian, now });

  it('is valid for seven days', () => {
    expect(invite.expiresAt.toISOString()).toBe('2026-12-23T12:00:00.000Z');
    expect(inviteStatus(invite, now)).toBe('PENDING');
  });

  it('can be accepted only once', () => {
    const accepted = acceptInvite(invite, ids.user, now);
    expect(accepted.success).toBe(true);
    if (!accepted.success) return;
    expect(acceptInvite(accepted.data, ids.user, now)).toMatchObject({
      success: false,
      error: { code: 'INVITE_ALREADY_USED' },
    });
  });

  it('rejects expired invites', () => {
    expect(acceptInvite(invite, ids.user, invite.expiresAt)).toMatchObject({
      success: false,
      error: { code: 'INVITE_EXPIRED' },
    });
  });

  it('rejects cancelled invites', () => {
    const cancelled = cancelInvite(invite, now);
    expect(cancelled.success).toBe(true);
    if (!cancelled.success) return;
    expect(acceptInvite(cancelled.data, ids.user, now)).toMatchObject({
      success: false,
      error: { code: 'INVITE_CANCELLED' },
    });
  });
});

describe('Pairing codes (RN-06)', () => {
  it('generates six digit codes', () => {
    expect(generatePairingCode(() => 42)).toBe('000042');
    expect(isPairingCodeFormat('123456')).toBe(true);
    expect(isPairingCodeFormat('12345a')).toBe(false);
  });

  it('expires in ten minutes', () => {
    const code = {
      id: 'code',
      childId: ids.child,
      familyId: ids.family,
      expiresAt: pairingCodeExpiry(now),
    };
    expect(redeemPairingCode(code, new Date(now.getTime() + 9 * 60_000)).success).toBe(true);
    expect(redeemPairingCode(code, new Date(now.getTime() + 10 * 60_000))).toMatchObject({
      success: false,
      error: { code: 'PAIRING_CODE_EXPIRED' },
    });
  });

  it('rejects unknown or used codes', () => {
    expect(redeemPairingCode(undefined, now)).toMatchObject({
      success: false,
      error: { code: 'PAIRING_CODE_INVALID' },
    });
    const used = {
      id: 'code',
      childId: ids.child,
      familyId: ids.family,
      expiresAt: pairingCodeExpiry(now),
      usedAt: now,
    };
    expect(redeemPairingCode(used, now)).toMatchObject({
      success: false,
      error: { code: 'PAIRING_CODE_INVALID' },
    });
  });
});

describe('Membership (RN-05)', () => {
  it('keeps at least one guardian', () => {
    expect(ensureGuardianCanLeave(1)).toMatchObject({
      success: false,
      error: { code: 'LAST_GUARDIAN' },
    });
    expect(ensureGuardianCanLeave(2).success).toBe(true);
  });
});
