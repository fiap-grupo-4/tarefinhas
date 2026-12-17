import { businessRules } from '../shared';
import type { ConfirmationLevel } from '../tasks';

export function experienceFor(input: {
  confirmationLevel: ConfirmationLevel;
  helpRequested: boolean;
}): number {
  return input.confirmationLevel === 'TRUST' && !input.helpRequested
    ? businessRules.experience.autonomous
    : businessRules.experience.default;
}
