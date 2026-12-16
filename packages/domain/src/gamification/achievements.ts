export interface ChildStats {
  approvedOccurrences: number;
  autonomousOccurrences: number;
  activeDays: number;
  skillExperience: readonly number[];
}

export interface AchievementDefinition {
  code: string;
  isEarned: (stats: ChildStats) => boolean;
}

export const achievementCatalog: readonly AchievementDefinition[] = [
  { code: 'FIRST_TASK', isEarned: (stats) => stats.approvedOccurrences >= 1 },
  { code: 'TEN_TASKS', isEarned: (stats) => stats.approvedOccurrences >= 10 },
  { code: 'FIFTY_TASKS', isEarned: (stats) => stats.approvedOccurrences >= 50 },
  { code: 'FIVE_ACTIVE_DAYS', isEarned: (stats) => stats.activeDays >= 5 },
  { code: 'TWENTY_ACTIVE_DAYS', isEarned: (stats) => stats.activeDays >= 20 },
  { code: 'TEN_AUTONOMOUS_TASKS', isEarned: (stats) => stats.autonomousOccurrences >= 10 },
  {
    code: 'FIRST_SKILL_PRACTICING',
    isEarned: (stats) => stats.skillExperience.some((xp) => xp >= 5),
  },
];

export function evaluateAchievements(
  stats: ChildStats,
  earned: readonly string[],
  catalog: readonly AchievementDefinition[] = achievementCatalog,
): string[] {
  const owned = new Set(earned);
  return catalog
    .filter((achievement) => !owned.has(achievement.code) && achievement.isEarned(stats))
    .map((achievement) => achievement.code);
}
