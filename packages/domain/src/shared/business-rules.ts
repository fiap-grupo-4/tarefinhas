export const businessRules = {
  points: { min: 0, max: 100 },
  guardianPin: { length: 4, maxAttempts: 5, lockMinutes: 15 },
  invite: { validityDays: 7 },
  pairingCode: { length: 6, validityMinutes: 10 },
  occurrenceGeneration: { weeksAhead: 2 },
  choiceGroup: { minOptions: 2, maxOptions: 3 },
  experience: { default: 1, autonomous: 2 },
  skillLevels: [
    { level: 'EXPLORING', threshold: 0 },
    { level: 'PRACTICING', threshold: 5 },
    { level: 'MASTERING', threshold: 15 },
    { level: 'TEACHING', threshold: 30 },
  ],
  periods: { afternoonStartsAt: 12, nightStartsAt: 18 },
  digest: { schoolEventsLookaheadDays: 2 },
  evidence: { retentionDays: 30 },
  returnMessage: { maxLength: 280 },
} as const;
