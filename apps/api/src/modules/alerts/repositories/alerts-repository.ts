import type { QuietHours } from '@app/domain';
import { sql } from 'kysely';
import type { DbExecutor } from '../../../shared/db';

export type PushPlatform = 'ios' | 'android' | 'web';
export type NotificationKind =
  | 'HELP_REQUESTED'
  | 'HELP_ANSWERED'
  | 'OCCURRENCE_APPROVED'
  | 'OCCURRENCE_RETURNED'
  | 'DAILY_DIGEST';

export interface NotificationInput {
  familyId: string;
  guardianId?: string | undefined;
  childId?: string | undefined;
  kind: NotificationKind;
  payload: Record<string, string | number>;
}

export interface DigestRecipient {
  guardianId: string;
  familyId: string;
  timezone: string;
  digestTime: string;
}

export interface DigestContent {
  pendingConfirmations: number;
  redemptionsToDeliver: number;
  upcomingSchoolEvents: { title: string; day: string; childNickname: string }[];
}

export interface GuardianQuietHours {
  /** Family timezone, in which the windows are read. */
  timezone: string;
  /** Only guardians who set a window. */
  quietHours: Map<string, QuietHours>;
}

export interface AlertsRepository {
  guardianQuietHours(familyId: string): Promise<GuardianQuietHours>;
  savePushToken(input: {
    familyId: string;
    guardianId?: string | undefined;
    childDeviceId?: string | undefined;
    token: string;
    platform: PushPlatform;
  }): Promise<void>;
  guardianTokens(
    familyId: string,
    guardianId?: string,
  ): Promise<{ guardianId: string; token: string }[]>;
  guardianIds(familyId: string): Promise<string[]>;
  guardianName(guardianId: string): Promise<string | undefined>;
  childTokens(childId: string): Promise<string[]>;
  childNickname(childId: string): Promise<string | undefined>;
  occurrenceTitle(occurrenceId: string): Promise<string | undefined>;
  insertNotifications(notifications: NotificationInput[]): Promise<void>;
  digestRecipients(): Promise<DigestRecipient[]>;
  digestContent(familyId: string, fromDay: string, toDay: string): Promise<DigestContent>;
  /** Claims the digest of that day. `false` when it was already claimed. */
  markDigestSent(guardianId: string, familyId: string, day: string): Promise<boolean>;
  /** Gives the claim back when the digest could not be delivered. */
  releaseDigest(guardianId: string, day: string): Promise<void>;
}

export function createAlertsRepository(db: DbExecutor): AlertsRepository {
  return {
    async savePushToken(input) {
      await db
        .insertInto('pushToken')
        .values({
          familyId: input.familyId,
          guardianId: input.guardianId ?? null,
          childDeviceId: input.childDeviceId ?? null,
          token: input.token,
          platform: input.platform,
        })
        .onConflict((oc) =>
          oc.column('token').doUpdateSet({
            familyId: input.familyId,
            guardianId: input.guardianId ?? null,
            childDeviceId: input.childDeviceId ?? null,
            platform: input.platform,
          }),
        )
        .execute();
    },

    async guardianTokens(familyId, guardianId) {
      let query = db
        .selectFrom('pushToken')
        .select(['guardianId', 'token'])
        .where('familyId', '=', familyId)
        .where('guardianId', 'is not', null);
      if (guardianId) query = query.where('guardianId', '=', guardianId);
      const rows = await query.execute();
      return rows.map((row) => ({ guardianId: row.guardianId as string, token: row.token }));
    },

    async guardianIds(familyId) {
      const rows = await db
        .selectFrom('guardian')
        .select('id')
        .where('familyId', '=', familyId)
        .execute();
      return rows.map((row) => row.id);
    },

    async guardianQuietHours(familyId) {
      const family = await db
        .selectFrom('family')
        .select('timezone')
        .where('id', '=', familyId)
        .executeTakeFirstOrThrow();
      const rows = await db
        .selectFrom('preferences')
        .select(['guardianId', 'quietHoursStart', 'quietHoursEnd'])
        .where('familyId', '=', familyId)
        .where('guardianId', 'is not', null)
        .where('quietHoursStart', 'is not', null)
        .execute();
      return {
        timezone: family.timezone,
        quietHours: new Map(
          rows.map((row) => [
            row.guardianId as string,
            {
              start: (row.quietHoursStart as string).slice(0, 5),
              end: (row.quietHoursEnd as string).slice(0, 5),
            },
          ]),
        ),
      };
    },

    async guardianName(guardianId) {
      const row = await db
        .selectFrom('guardian')
        .select('displayName')
        .where('id', '=', guardianId)
        .executeTakeFirst();
      return row?.displayName;
    },

    async childTokens(childId) {
      const rows = await db
        .selectFrom('pushToken as p')
        .innerJoin('childDevice as d', 'd.id', 'p.childDeviceId')
        .select('p.token')
        .where('d.childId', '=', childId)
        .where('d.revokedAt', 'is', null)
        .execute();
      return rows.map((row) => row.token);
    },

    async childNickname(childId) {
      const row = await db
        .selectFrom('child')
        .select('nickname')
        .where('id', '=', childId)
        .executeTakeFirst();
      return row?.nickname;
    },

    async occurrenceTitle(occurrenceId) {
      const row = await db
        .selectFrom('occurrence')
        .select('titleSnapshot')
        .where('id', '=', occurrenceId)
        .executeTakeFirst();
      return row?.titleSnapshot;
    },

    async insertNotifications(notifications) {
      if (notifications.length === 0) return;
      await db
        .insertInto('notification')
        .values(
          notifications.map((notification) => ({
            familyId: notification.familyId,
            guardianId: notification.guardianId ?? null,
            childId: notification.childId ?? null,
            kind: notification.kind,
            payload: JSON.stringify(notification.payload),
          })),
        )
        .execute();
    },

    async digestRecipients() {
      const rows = await db
        .selectFrom('guardian as g')
        .innerJoin('family as f', 'f.id', 'g.familyId')
        .select(['g.id as guardianId', 'g.familyId', 'f.timezone', 'g.digestTime'])
        .where('g.digestTime', 'is not', null)
        .execute();
      return rows.map((row) => ({ ...row, digestTime: (row.digestTime as string).slice(0, 5) }));
    },

    async digestContent(familyId, fromDay, toDay) {
      const counts = await db
        .selectFrom('family as f')
        .select([
          sql<number>`(select count(*)::integer from occurrence o where o.family_id = f.id and o.status = 'SUBMITTED')`.as(
            'pendingConfirmations',
          ),
          sql<number>`(select count(*)::integer from redemption r where r.family_id = f.id and r.status = 'REQUESTED')`.as(
            'redemptionsToDeliver',
          ),
        ])
        .where('f.id', '=', familyId)
        .executeTakeFirst();
      const events = await db
        .selectFrom('schoolEvent as e')
        .innerJoin('child as c', 'c.id', 'e.childId')
        .select(['e.title', 'e.day', 'c.nickname as childNickname'])
        .where('e.familyId', '=', familyId)
        .where('e.day', '>=', fromDay)
        .where('e.day', '<=', toDay)
        .orderBy('e.day')
        .execute();
      return {
        pendingConfirmations: counts?.pendingConfirmations ?? 0,
        redemptionsToDeliver: counts?.redemptionsToDeliver ?? 0,
        upcomingSchoolEvents: events,
      };
    },

    async markDigestSent(guardianId, familyId, day) {
      const rows = await db
        .insertInto('digestLog')
        .values({ guardianId, familyId, day })
        .onConflict((oc) => oc.columns(['guardianId', 'day']).doNothing())
        .returning('guardianId')
        .execute();
      return rows.length > 0;
    },

    async releaseDigest(guardianId, day) {
      await db
        .deleteFrom('digestLog')
        .where('guardianId', '=', guardianId)
        .where('day', '=', day)
        .execute();
    },
  };
}
