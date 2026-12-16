import { businessRules, DomainError, fail, isDigitString, ok, type Result } from '../shared';

export interface PinAttemptState {
  failedAttempts: number;
  lockedUntil?: Date | undefined;
}

export function validateGuardianPin(pin: string): Result<string, DomainError> {
  return isDigitString(pin, businessRules.guardianPin.length)
    ? ok(pin)
    : fail(
        new DomainError(
          'INVALID_PIN',
          `PIN must have exactly ${businessRules.guardianPin.length} digits`,
        ),
      );
}

export function isPinLocked(state: PinAttemptState, now: Date): boolean {
  return state.lockedUntil !== undefined && state.lockedUntil.getTime() > now.getTime();
}

export function ensurePinNotLocked(state: PinAttemptState, now: Date): Result<void, DomainError> {
  return isPinLocked(state, now)
    ? fail(
        new DomainError('PIN_ATTEMPTS_EXCEEDED', 'Too many PIN attempts', {
          lockedUntil: state.lockedUntil?.toISOString(),
        }),
      )
    : ok(undefined);
}

export function registerPinAttempt(
  state: PinAttemptState,
  succeeded: boolean,
  now: Date,
): PinAttemptState {
  if (succeeded) return { failedAttempts: 0 };
  const failedAttempts = state.failedAttempts + 1;
  if (failedAttempts >= businessRules.guardianPin.maxAttempts) {
    return {
      failedAttempts: 0,
      lockedUntil: new Date(now.getTime() + businessRules.guardianPin.lockMinutes * 60_000),
    };
  }
  return { failedAttempts };
}
