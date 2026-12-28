import type { QuietHours } from '@app/domain';
import type {
  AlertsRepository,
  DigestContent,
  DigestRecipient,
  NotificationInput,
  PushPlatform,
} from './alerts-repository';

export class InMemoryAlertsRepository implements AlertsRepository {
  readonly quietHours = new Map<string, QuietHours>();
  timezone = 'America/Sao_Paulo';
  readonly tokens: {
    familyId: string;
    guardianId?: string | undefined;
    childDeviceId?: string | undefined;
    childId?: string | undefined;
    token: string;
    platform: PushPlatform;
  }[] = [];
  readonly notifications: NotificationInput[] = [];
  readonly guardians: { id: string; familyId: string; displayName: string }[] = [];
  readonly children = new Map<string, string>();
  readonly titles = new Map<string, string>();
  readonly recipients: DigestRecipient[] = [];
  readonly digestLog = new Set<string>();
  content: DigestContent = {
    pendingConfirmations: 0,
    redemptionsToDeliver: 0,
    upcomingSchoolEvents: [],
  };

  async savePushToken(input: {
    familyId: string;
    guardianId?: string | undefined;
    childDeviceId?: string | undefined;
    token: string;
    platform: PushPlatform;
  }) {
    const index = this.tokens.findIndex((entry) => entry.token === input.token);
    if (index >= 0) this.tokens.splice(index, 1);
    this.tokens.push(input);
  }

  async guardianTokens(familyId: string, guardianId?: string) {
    return this.tokens
      .filter(
        (entry) =>
          entry.familyId === familyId &&
          entry.guardianId &&
          (!guardianId || entry.guardianId === guardianId),
      )
      .map((entry) => ({ guardianId: entry.guardianId as string, token: entry.token }));
  }

  async guardianIds(familyId: string) {
    return this.guardians
      .filter((guardian) => guardian.familyId === familyId)
      .map((guardian) => guardian.id);
  }

  async guardianQuietHours() {
    return { timezone: this.timezone, quietHours: this.quietHours };
  }

  async guardianName(guardianId: string) {
    return this.guardians.find((guardian) => guardian.id === guardianId)?.displayName;
  }

  async childTokens(childId: string) {
    return this.tokens.filter((entry) => entry.childId === childId).map((entry) => entry.token);
  }

  async childNickname(childId: string) {
    return this.children.get(childId);
  }

  async occurrenceTitle(occurrenceId: string) {
    return this.titles.get(occurrenceId);
  }

  async insertNotifications(notifications: NotificationInput[]) {
    this.notifications.push(...notifications);
  }

  async digestRecipients() {
    return this.recipients;
  }

  async digestContent() {
    return this.content;
  }

  async markDigestSent(guardianId: string, _familyId: string, day: string) {
    const key = `${guardianId}:${day}`;
    if (this.digestLog.has(key)) return false;
    this.digestLog.add(key);
    return true;
  }

  async releaseDigest(guardianId: string, day: string) {
    this.digestLog.delete(`${guardianId}:${day}`);
  }
}
