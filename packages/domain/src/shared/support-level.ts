export const supportLevels = ['FULL', 'MILESTONES', 'TASK_ONLY'] as const;
export type SupportLevel = (typeof supportLevels)[number];
