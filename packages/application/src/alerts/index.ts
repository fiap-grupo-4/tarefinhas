import { ok, validateDigestTime } from '@app/domain';
import { fromDomain, type AppResult, type UseCase } from '../shared';

export type FamilyEventTopic =
  | 'occurrence'
  | 'help_request'
  | 'redemption'
  | 'points_ledger'
  | 'notification'
  | 'preferences'
  | 'daily_choice'
  | 'school_event'
  | 'child_achievement';

export interface FamilyEvent {
  topic: FamilyEventTopic;
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  recordId?: string | undefined;
}

export interface FamilyEventsChannel {
  subscribe(familyId: string, listener: (event: FamilyEvent) => void): () => void;
}

export interface NotificationItem {
  id: string;
  kind: string;
  payload: Record<string, unknown>;
  readAt?: string | undefined;
  createdAt: string;
}

export interface NotificationsRepository {
  list(limit: number): Promise<NotificationItem[]>;
  markRead(id: string): Promise<void>;
}

export interface PushRegistrationGateway {
  register(token: string, platform: 'ios' | 'android' | 'web'): Promise<AppResult<void>>;
}

export class RegisterDevice implements UseCase<
  { token: string; platform: 'ios' | 'android' | 'web' },
  void
> {
  constructor(private readonly push: PushRegistrationGateway) {}

  execute(input: { token: string; platform: 'ios' | 'android' | 'web' }) {
    return this.push.register(input.token, input.platform);
  }
}

export class SubscribeToFamilyEvents {
  constructor(private readonly channel: FamilyEventsChannel) {}

  execute(input: {
    familyId: string;
    topics?: FamilyEventTopic[];
    onEvent: (event: FamilyEvent) => void;
  }): () => void {
    const topics = input.topics ? new Set(input.topics) : undefined;
    return this.channel.subscribe(input.familyId, (event) => {
      if (!topics || topics.has(event.topic)) input.onEvent(event);
    });
  }
}

export class ListNotifications implements UseCase<{ limit?: number }, NotificationItem[]> {
  constructor(private readonly notifications: NotificationsRepository) {}

  async execute(input: { limit?: number } = {}) {
    return ok(await this.notifications.list(input.limit ?? 30));
  }
}

export class MarkNotificationRead implements UseCase<{ notificationId: string }, void> {
  constructor(private readonly notifications: NotificationsRepository) {}

  async execute(input: { notificationId: string }) {
    await this.notifications.markRead(input.notificationId);
    return ok(undefined);
  }
}

export interface DigestSettings {
  /** Full hour as HH:00 in the family timezone; `null` turns the digest off. */
  digestTime: string | null;
}

/** Reads and writes only the signed-in guardian's own value. */
export interface DigestScheduleRepository {
  get(): Promise<AppResult<DigestSettings>>;
  save(digestTime: string | null): Promise<AppResult<void>>;
}

export class GetDigestTime implements UseCase<void, DigestSettings> {
  constructor(private readonly schedule: DigestScheduleRepository) {}

  execute() {
    return this.schedule.get();
  }
}

export class SetDigestTime implements UseCase<{ digestTime: string | null }, DigestSettings> {
  constructor(private readonly schedule: DigestScheduleRepository) {}

  async execute(input: { digestTime: string | null }) {
    const digestTime = fromDomain(validateDigestTime(input.digestTime));
    if (!digestTime.success) return digestTime;
    const saved = await this.schedule.save(digestTime.data);
    return saved.success ? ok({ digestTime: digestTime.data }) : saved;
  }
}
