import { ok, skillProgressFor, type SkillProgress } from '@app/domain';
import type { AppResult, UseCase } from '../shared';

export interface ProgressSnapshot {
  balance: number;
  skills: { skillCode: string; skillName: string; experience: number }[];
  achievements: string[];
  recentDays: { day: string; completed: number }[];
}

export interface ProgressQuery {
  progress(childId: string): Promise<AppResult<ProgressSnapshot>>;
  statement(
    childId: string,
    limit: number,
  ): Promise<AppResult<{ amount: number; reason: string; createdAt: string }[]>>;
}

export interface ProgressView {
  balance: number;
  skills: (SkillProgress & { skillCode: string; skillName: string })[];
  achievements: string[];
  recentDays: { day: string; completed: number }[];
}

export class GetProgress implements UseCase<{ childId: string }, ProgressView> {
  constructor(private readonly progress: ProgressQuery) {}

  async execute(input: { childId: string }) {
    const read = await this.progress.progress(input.childId);
    if (!read.success) return read;
    const snapshot = read.data;
    return ok({
      ...snapshot,
      skills: snapshot.skills.map((skill) => ({
        skillCode: skill.skillCode,
        skillName: skill.skillName,
        ...skillProgressFor(skill.experience),
      })),
    });
  }
}

export class GetPointsStatement implements UseCase<
  { childId: string; limit?: number },
  { amount: number; reason: string; createdAt: string }[]
> {
  constructor(private readonly progress: ProgressQuery) {}

  async execute(input: { childId: string; limit?: number }) {
    return this.progress.statement(input.childId, input.limit ?? 50);
  }
}
