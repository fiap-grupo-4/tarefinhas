export type NotificationEvent =
  'HELP_REQUESTED' | 'OCCURRENCE_APPROVED' | 'OCCURRENCE_RETURNED' | 'OCCURRENCE_SUBMITTED';

export type NotificationAudience = 'GUARDIANS' | 'CHILD' | 'NONE';

export interface NotificationDecision {
  audience: NotificationAudience;
  immediate: boolean;
}

export function notificationFor(
  event: NotificationEvent,
  context: { childInFocusMode: boolean },
): NotificationDecision {
  switch (event) {
    case 'HELP_REQUESTED':
      return { audience: 'GUARDIANS', immediate: true };
    case 'OCCURRENCE_APPROVED':
    case 'OCCURRENCE_RETURNED':
      return context.childInFocusMode
        ? { audience: 'NONE', immediate: false }
        : { audience: 'CHILD', immediate: true };
    case 'OCCURRENCE_SUBMITTED':
      return { audience: 'NONE', immediate: false };
  }
}

export function childReminderFor(settings: { remindersEnabled: boolean; lowStimulus: boolean }): {
  send: boolean;
  silent: boolean;
} {
  return { send: settings.remindersEnabled, silent: settings.lowStimulus };
}
