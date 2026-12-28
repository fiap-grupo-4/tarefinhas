/** Roots of the query keys. A screen appends its filters: `[...queryKeys.history, childId]`. */
export const queryKeys = {
  session: ['session'],
  children: ['children'],
  guardians: ['family', 'guardians'],
  invites: ['family', 'invites'],
  history: ['approval-history'],
  queue: ['confirmations'],
  panel: ['panel'],
  day: ['day'],
  tasks: ['tasks'],
  rewards: ['rewards'],
  agenda: ['agenda'],
  alerts: ['alerts'],
  settings: ['settings'],
} as const;
