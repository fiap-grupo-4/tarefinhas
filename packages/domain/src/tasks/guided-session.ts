import { DomainError, fail, ok, type Result } from '../shared';
import type { Occurrence } from './occurrence';

export function completeStep(
  occurrence: Pick<Occurrence, 'status' | 'currentStep'>,
  stepCount: number,
  stepPosition: number,
): Result<number, DomainError> {
  if (occurrence.status !== 'IN_PROGRESS') {
    return fail(
      new DomainError('INVALID_TRANSITION', 'Steps can only be completed while in progress', {
        status: occurrence.status,
      }),
    );
  }
  if (stepPosition !== occurrence.currentStep + 1 || stepPosition > stepCount) {
    return fail(
      new DomainError('STEP_OUT_OF_ORDER', 'Steps must be completed in order', {
        expected: occurrence.currentStep + 1,
        received: stepPosition,
      }),
    );
  }
  return ok(stepPosition);
}

export function ensureStepsCompleted(
  occurrence: Pick<Occurrence, 'currentStep'>,
  stepCount: number,
): Result<void, DomainError> {
  return occurrence.currentStep >= stepCount
    ? ok(undefined)
    : fail(
        new DomainError('STEPS_INCOMPLETE', 'All steps must be completed before submitting', {
          currentStep: occurrence.currentStep,
          stepCount,
        }),
      );
}

export type FocusSessionState = 'RUNNING' | 'PAUSED' | 'TIME_UP' | 'FINISHED';
export type FocusSessionEvent = 'PAUSE' | 'RESUME' | 'TIME_ELAPSED' | 'EXTEND' | 'FINISH';

const focusTransitions: Record<
  FocusSessionState,
  Partial<Record<FocusSessionEvent, FocusSessionState>>
> = {
  RUNNING: { PAUSE: 'PAUSED', TIME_ELAPSED: 'TIME_UP', FINISH: 'FINISHED' },
  PAUSED: { RESUME: 'RUNNING', FINISH: 'FINISHED' },
  TIME_UP: { EXTEND: 'RUNNING', PAUSE: 'PAUSED', FINISH: 'FINISHED' },
  FINISHED: {},
};

export function transitionFocusSession(
  state: FocusSessionState,
  event: FocusSessionEvent,
): Result<FocusSessionState, DomainError> {
  const next = focusTransitions[state][event];
  return next
    ? ok(next)
    : fail(new DomainError('INVALID_TRANSITION', `Cannot apply ${event} to a ${state} session`));
}
