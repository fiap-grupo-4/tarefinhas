import type { ApprovalItemResult } from '@app/domain';

/** Which items of a batch went through, which were already done by another guardian, and which failed. */
export function batchSummary(results: ApprovalItemResult[]) {
  const idsWith = (outcome: ApprovalItemResult['outcome']) =>
    results.filter((result) => result.outcome === outcome).map((result) => result.occurrenceId);
  return {
    approved: idsWith('APPROVED'),
    alreadyHandled: idsWith('ALREADY_HANDLED'),
    failed: idsWith('FAILED'),
  };
}

/** The icon of a task, or a generic one when the name is not in the icon set. */
export function taskIconName(icon: string, known: readonly string[]): string {
  return known.includes(icon) ? icon : 'check';
}
