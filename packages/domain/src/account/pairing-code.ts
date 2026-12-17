import {
  addMinutes,
  businessRules,
  DomainError,
  fail,
  isDigitString,
  ok,
  type Result,
} from '../shared';

export interface PairingCode {
  id: string;
  childId: string;
  familyId: string;
  expiresAt: Date;
  usedAt?: Date | undefined;
}

export function generatePairingCode(randomInt: (maxExclusive: number) => number): string {
  const max = 10 ** businessRules.pairingCode.length;
  return String(randomInt(max)).padStart(businessRules.pairingCode.length, '0');
}

export function isPairingCodeFormat(code: string): boolean {
  return isDigitString(code, businessRules.pairingCode.length);
}

export function pairingCodeExpiry(now: Date): Date {
  return addMinutes(now, businessRules.pairingCode.validityMinutes);
}

export function redeemPairingCode(
  pairingCode: PairingCode | undefined,
  now: Date,
): Result<PairingCode, DomainError> {
  if (!pairingCode || pairingCode.usedAt) {
    return fail(new DomainError('PAIRING_CODE_INVALID', 'Pairing code is invalid'));
  }
  if (pairingCode.expiresAt.getTime() <= now.getTime()) {
    return fail(new DomainError('PAIRING_CODE_EXPIRED', 'Pairing code has expired'));
  }
  return ok({ ...pairingCode, usedAt: now });
}
