import { evaluateAchievements, skillProgressFor } from '@app/domain';
import type { GamificationRepository } from '../repositories/gamification-repository';

export function createGamificationUseCases(repository: GamificationRepository) {
  return {
    async awardAchievements(input: { childId: string; familyId: string }): Promise<string[]> {
      const [stats, earned] = await Promise.all([
        repository.stats(input.childId),
        repository.earnedAchievements(input.childId),
      ]);
      const codes = evaluateAchievements(stats, earned);
      await repository.grantAchievements({ ...input, codes });
      return codes;
    },

    async pointsStatement(childId: string, limit = 50) {
      const [balance, entries] = await Promise.all([
        repository.balanceOf(childId),
        repository.statement(childId, limit),
      ]);
      return { balance, entries };
    },

    async progress(childId: string) {
      const [balance, skills, achievements] = await Promise.all([
        repository.balanceOf(childId),
        repository.progress(childId),
        repository.earnedAchievements(childId),
      ]);
      return {
        balance,
        skills: skills.map((skill) => ({
          skillCode: skill.skillCode,
          skillName: skill.skillName,
          ...skillProgressFor(skill.experience),
        })),
        achievements,
      };
    },
  };
}

export type GamificationUseCases = ReturnType<typeof createGamificationUseCases>;
