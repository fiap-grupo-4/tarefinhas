import {
  experienceFor,
  pointsEffectOfTransition,
  type ConfirmationLevel,
  type OccurrenceStatus,
} from '@app/domain';
import type { GamificationRepository } from '../repositories/gamification-repository';

export interface CreditApprovalInput {
  familyId: string;
  childId: string;
  occurrenceId: string;
  from: OccurrenceStatus;
  pointsSnapshot: number;
  confirmationLevel: ConfirmationLevel;
  helpRequested: boolean;
  skillId: string;
}

export interface CreditApprovalResult {
  pointsCredited: number;
  experienceGained: number;
}

export async function creditApproval(
  repository: GamificationRepository,
  input: CreditApprovalInput,
): Promise<CreditApprovalResult> {
  const entry = pointsEffectOfTransition({
    childId: input.childId,
    occurrenceId: input.occurrenceId,
    from: input.from,
    to: 'APPROVED',
    pointsSnapshot: input.pointsSnapshot,
  });
  if (!entry) return { pointsCredited: 0, experienceGained: 0 };

  const inserted = await repository.insertLedgerEntry({ ...entry, familyId: input.familyId });
  if (!inserted) return { pointsCredited: 0, experienceGained: 0 };

  const experience = experienceFor({
    confirmationLevel: input.confirmationLevel,
    helpRequested: input.helpRequested,
  });
  await repository.addExperience({
    childId: input.childId,
    familyId: input.familyId,
    skillId: input.skillId,
    amount: experience,
  });
  return { pointsCredited: entry.amount, experienceGained: experience };
}
