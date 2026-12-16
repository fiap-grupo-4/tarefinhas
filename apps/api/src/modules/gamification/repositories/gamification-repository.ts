import type { ChildStats, LedgerEntry } from '@app/domain';
import { sql } from 'kysely';
import { isUniqueViolation, type DbExecutor } from '../../../shared/db';

export interface StatementEntry {
  amount: number;
  reason: string;
  referenceId: string;
  createdAt: string;
}

export interface SkillExperience {
  skillCode: string;
  skillName: string;
  experience: number;
}

export interface GamificationRepository {
  insertLedgerEntry(entry: LedgerEntry & { familyId: string }): Promise<boolean>;
  balanceOf(childId: string): Promise<number>;
  lockChild(childId: string): Promise<void>;
  addExperience(input: {
    childId: string;
    familyId: string;
    skillId: string;
    amount: number;
  }): Promise<void>;
  statement(childId: string, limit: number): Promise<StatementEntry[]>;
  stats(childId: string): Promise<ChildStats>;
  earnedAchievements(childId: string): Promise<string[]>;
  grantAchievements(input: { childId: string; familyId: string; codes: string[] }): Promise<void>;
  progress(childId: string): Promise<SkillExperience[]>;
}

export function createGamificationRepository(db: DbExecutor): GamificationRepository {
  return {
    async insertLedgerEntry(entry) {
      try {
        await db
          .insertInto('pointsLedger')
          .values({
            familyId: entry.familyId,
            childId: entry.childId,
            amount: entry.amount,
            reason: entry.reason,
            referenceId: entry.referenceId,
          })
          .execute();
        return true;
      } catch (error) {
        if (isUniqueViolation(error)) return false;
        throw error;
      }
    },

    async balanceOf(childId) {
      const row = await db
        .selectFrom('pointsLedger')
        .select(sql<number>`coalesce(sum(amount), 0)::integer`.as('balance'))
        .where('childId', '=', childId)
        .executeTakeFirst();
      return row?.balance ?? 0;
    },

    async lockChild(childId) {
      await db.selectFrom('child').select('id').where('id', '=', childId).forUpdate().execute();
    },

    async addExperience({ childId, familyId, skillId, amount }) {
      await db
        .insertInto('childSkill')
        .values({ childId, familyId, skillId, experience: amount })
        .onConflict((oc) =>
          oc.columns(['childId', 'skillId']).doUpdateSet({
            experience: sql`child_skill.experience + excluded.experience`,
            updatedAt: sql`now()`,
          }),
        )
        .execute();
    },

    async statement(childId, limit) {
      const rows = await db
        .selectFrom('pointsLedger')
        .select(['amount', 'reason', 'referenceId', 'createdAt'])
        .where('childId', '=', childId)
        .orderBy('createdAt', 'desc')
        .limit(limit)
        .execute();
      return rows.map((row) => ({ ...row, createdAt: new Date(row.createdAt).toISOString() }));
    },

    async stats(childId) {
      const row = await db
        .selectFrom('occurrence as o')
        .innerJoin('task as t', 't.id', 'o.taskId')
        .select([
          sql<number>`count(*)::integer`.as('approved'),
          sql<number>`count(*) filter (where t.confirmation_level = 'TRUST' and not o.help_requested)::integer`.as(
            'autonomous',
          ),
          sql<number>`count(distinct o.day)::integer`.as('activeDays'),
        ])
        .where('o.childId', '=', childId)
        .where('o.status', '=', 'APPROVED')
        .executeTakeFirst();
      const skills = await db
        .selectFrom('childSkill')
        .select('experience')
        .where('childId', '=', childId)
        .execute();
      return {
        approvedOccurrences: row?.approved ?? 0,
        autonomousOccurrences: row?.autonomous ?? 0,
        activeDays: row?.activeDays ?? 0,
        skillExperience: skills.map((skill) => skill.experience),
      };
    },

    async earnedAchievements(childId) {
      const rows = await db
        .selectFrom('childAchievement')
        .select('code')
        .where('childId', '=', childId)
        .execute();
      return rows.map((row) => row.code);
    },

    async grantAchievements({ childId, familyId, codes }) {
      if (codes.length === 0) return;
      await db
        .insertInto('childAchievement')
        .values(codes.map((code) => ({ childId, familyId, code })))
        .onConflict((oc) => oc.columns(['childId', 'code']).doNothing())
        .execute();
    },

    async progress(childId) {
      const rows = await db
        .selectFrom('childProgress')
        .select(['skillCode', 'skillName', 'experience'])
        .where('childId', '=', childId)
        .orderBy('skillPosition')
        .execute();
      return rows.map((row) => ({
        skillCode: row.skillCode ?? '',
        skillName: row.skillName ?? '',
        experience: Number(row.experience ?? 0),
      }));
    },
  };
}
