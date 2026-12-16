import type { FamilyEvent, FamilyEventsChannel, FamilyEventTopic } from '@app/application';
import type { DbClient } from '../supabase';

const TOPIC_TABLES: Record<FamilyEventTopic, string> = {
  occurrence: 'occurrence',
  help_request: 'help_request',
  redemption: 'redemption',
  points_ledger: 'points_ledger',
  notification: 'notification',
  preferences: 'preferences',
  daily_choice: 'daily_choice',
  school_event: 'school_event',
  child_achievement: 'child_achievement',
};

interface ChangePayload {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  new: { id?: string };
  old: { id?: string };
}

export class RealtimeFamilyEventsChannel implements FamilyEventsChannel {
  constructor(private readonly supabase: DbClient) {}

  subscribe(familyId: string, listener: (event: FamilyEvent) => void) {
    let channel = this.supabase.channel(`family:${familyId}`);
    for (const [topic, table] of Object.entries(TOPIC_TABLES)) {
      channel = channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table, filter: `family_id=eq.${familyId}` },
        (payload) => {
          const change = payload as unknown as ChangePayload;
          listener({
            topic: topic as FamilyEventTopic,
            type: change.eventType,
            recordId: change.new?.id ?? change.old?.id,
          });
        },
      );
    }
    channel.subscribe();
    return () => {
      void this.supabase.removeChannel(channel);
    };
  }
}
