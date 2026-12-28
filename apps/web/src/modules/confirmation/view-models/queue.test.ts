import type { ApprovalItemResult } from '@app/domain';
import { describe, expect, it } from 'vitest';
import { batchSummary, taskIconName } from './queue';

describe('batchSummary', () => {
  it('counts approved, already handled and failed items separately', () => {
    const results: ApprovalItemResult[] = [
      { occurrenceId: 'a', outcome: 'APPROVED' },
      { occurrenceId: 'b', outcome: 'ALREADY_HANDLED', errorCode: 'OCCURRENCE_ALREADY_APPROVED' },
      { occurrenceId: 'c', outcome: 'FAILED', errorCode: 'NETWORK_ERROR' },
    ];
    expect(batchSummary(results)).toEqual({
      approved: ['a'],
      alreadyHandled: ['b'],
      failed: ['c'],
    });
  });
});

describe('taskIconName', () => {
  it('keeps a known icon and falls back to a generic one', () => {
    expect(taskIconName('book', ['book', 'check'])).toBe('book');
    expect(taskIconName('mystery', ['book', 'check'])).toBe('check');
  });
});
