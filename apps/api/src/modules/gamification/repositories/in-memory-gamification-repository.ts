import { balanceOf, defaultSkills, type LedgerEntry } from '@app/domain';
import type { GamificationRepository } from './gamification-repository';

export class InMemoryGamificationRepository implements GamificationRepository {
  readonly ledger: (LedgerEntry & { familyId: string; createdAt: string })[] = [];
  readonly experience = new Map<string, number>();
  readonly achievements = new Map<string, string[]>();
  activeDays = 1;

  async insertLedgerEntry(entry: LedgerEntry & { familyId: string }) {
    if (
      this.ledger.some(
        (item) => item.reason === entry.reason && item.referenceId === entry.referenceId,
      )
    ) {
      return false;
    }
    this.ledger.push({ ...entry, createdAt: new Date().toISOString() });
    return true;
  }

  async balanceOf(childId: string) {
    return balanceOf(this.ledger.filter((entry) => entry.childId === childId));
  }

  async lockChild() {}

  async addExperience({
    childId,
    skillId,
    amount,
  }: {
    childId: string;
    skillId: string;
    amount: number;
  }) {
    const key = `${childId}:${skillId}`;
    this.experience.set(key, (this.experience.get(key) ?? 0) + amount);
  }

  async statement(childId: string, limit: number) {
    return this.ledger
      .filter((entry) => entry.childId === childId)
      .slice(-limit)
      .reverse()
      .map(({ amount, reason, referenceId, createdAt }) => ({
        amount,
        reason,
        referenceId,
        createdAt,
      }));
  }

  async stats(childId: string) {
    const credits = this.ledger.filter(
      (entry) => entry.childId === childId && entry.reason === 'CREDIT_APPROVAL',
    );
    return {
      approvedOccurrences: credits.length,
      autonomousOccurrences: 0,
      activeDays: credits.length > 0 ? this.activeDays : 0,
      skillExperience: [...this.experience.entries()]
        .filter(([key]) => key.startsWith(`${childId}:`))
        .map(([, value]) => value),
    };
  }

  async earnedAchievements(childId: string) {
    return this.achievements.get(childId) ?? [];
  }

  async grantAchievements({ childId, codes }: { childId: string; codes: string[] }) {
    this.achievements.set(childId, [
      ...new Set([...(this.achievements.get(childId) ?? []), ...codes]),
    ]);
  }

  async progress(childId: string) {
    return defaultSkills.map((skillCode) => ({
      skillCode,
      skillName: skillCode,
      experience: this.experience.get(`${childId}:${skillCode}`) ?? 0,
    }));
  }
}
