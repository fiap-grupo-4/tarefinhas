import { describe, expect, it } from 'vitest';
import {
  approveOccurrence,
  confirmationStrategyFor,
  returnOccurrence,
  toApprovalItemResult,
  validateReturnMessage,
} from '.';

const now = new Date('2026-12-16T12:00:00.000Z');

describe('Confirmation strategies (RN-25 to RN-27)', () => {
  it('approves immediately and credits at trust level', () => {
    expect(confirmationStrategyFor('TRUST').submit({ status: 'IN_PROGRESS' })).toEqual({
      success: true,
      data: { status: 'APPROVED', creditsNow: true },
    });
  });

  it('waits for the guardian at guardian level', () => {
    expect(confirmationStrategyFor('GUARDIAN').submit({ status: 'IN_PROGRESS' })).toEqual({
      success: true,
      data: { status: 'SUBMITTED', creditsNow: false },
    });
  });

  it('requires a photo at evidence level', () => {
    const strategy = confirmationStrategyFor('EVIDENCE');
    expect(strategy.submit({ status: 'IN_PROGRESS' })).toMatchObject({
      success: false,
      error: { code: 'EVIDENCE_REQUIRED' },
    });
    expect(strategy.submit({ status: 'IN_PROGRESS', evidencePath: 'family/photo.jpg' })).toEqual({
      success: true,
      data: { status: 'SUBMITTED', creditsNow: false },
    });
  });

  it.each(['TRUST', 'GUARDIAN', 'EVIDENCE'] as const)(
    'rejects submitting outside of progress at %s level',
    (level) => {
      expect(
        confirmationStrategyFor(level).submit({ status: 'PENDING', evidencePath: 'x' }),
      ).toMatchObject({
        success: false,
        error: { code: 'INVALID_TRANSITION' },
      });
    },
  );
});

describe('Approval (RN-28 to RN-31)', () => {
  it('records who approved and when', () => {
    expect(approveOccurrence({ id: 'o1', status: 'SUBMITTED' }, 'g1', now)).toEqual({
      success: true,
      data: { occurrenceId: 'o1', guardianId: 'g1', decision: 'APPROVE', createdAt: now },
    });
  });

  it('approves only once', () => {
    expect(approveOccurrence({ id: 'o1', status: 'APPROVED' }, 'g1', now)).toMatchObject({
      success: false,
      error: { code: 'OCCURRENCE_ALREADY_APPROVED' },
    });
    expect(approveOccurrence({ id: 'o1', status: 'PENDING' }, 'g1', now)).toMatchObject({
      success: false,
      error: { code: 'INVALID_TRANSITION' },
    });
  });

  it('requires a short guidance message to return', () => {
    expect(returnOccurrence({ id: 'o1', status: 'SUBMITTED' }, 'g1', '  ', now)).toMatchObject({
      success: false,
      error: { code: 'RETURN_MESSAGE_REQUIRED' },
    });
    expect(validateReturnMessage('x'.repeat(281)).success).toBe(false);
    expect(
      returnOccurrence({ id: 'o1', status: 'SUBMITTED' }, 'g1', ' Falta guardar o estojo ', now),
    ).toMatchObject({
      success: true,
      data: { decision: 'RETURN', message: 'Falta guardar o estojo' },
    });
    expect(returnOccurrence({ id: 'o1', status: 'APPROVED' }, 'g1', 'Oi', now).success).toBe(false);
  });

  it('maps each batch item to its own outcome', () => {
    expect(
      toApprovalItemResult('a', approveOccurrence({ id: 'a', status: 'SUBMITTED' }, 'g', now)),
    ).toEqual({
      occurrenceId: 'a',
      outcome: 'APPROVED',
    });
    expect(
      toApprovalItemResult(
        'r',
        returnOccurrence({ id: 'r', status: 'SUBMITTED' }, 'g', 'Tente de novo', now),
      ),
    ).toEqual({ occurrenceId: 'r', outcome: 'RETURNED' });
    expect(
      toApprovalItemResult('b', approveOccurrence({ id: 'b', status: 'APPROVED' }, 'g', now)),
    ).toEqual({
      occurrenceId: 'b',
      outcome: 'ALREADY_HANDLED',
      errorCode: 'OCCURRENCE_ALREADY_APPROVED',
    });
    expect(
      toApprovalItemResult('c', approveOccurrence({ id: 'c', status: 'PENDING' }, 'g', now)),
    ).toEqual({
      occurrenceId: 'c',
      outcome: 'FAILED',
      errorCode: 'INVALID_TRANSITION',
    });
  });
});
