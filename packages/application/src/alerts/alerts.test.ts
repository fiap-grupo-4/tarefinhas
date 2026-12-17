import { describe, expect, it, vi } from 'vitest';
import { createUseCases, createSampleFamily } from '../testing';

const clock = { now: () => new Date('2030-01-05T09:00:00') };

describe('Alerts', () => {
  it('registers push tokens once', async () => {
    const sample = createSampleFamily({ clock });
    const useCases = createUseCases(sample.backend);
    await useCases.alerts.registerDevice.execute({
      token: 'ExponentPushToken[abc]',
      platform: 'android',
    });
    await useCases.alerts.registerDevice.execute({
      token: 'ExponentPushToken[abc]',
      platform: 'android',
    });
    expect(sample.backend.pushTokens).toEqual(['ExponentPushToken[abc]']);
  });

  it('filters subscribed topics and unsubscribes', async () => {
    const sample = createSampleFamily({ clock });
    const useCases = createUseCases(sample.backend);
    const onEvent = vi.fn();
    const unsubscribe = useCases.alerts.subscribeToFamilyEvents.execute({
      familyId: sample.familyId,
      topics: ['occurrence'],
      onEvent,
    });
    sample.backend.emit({ topic: 'occurrence', type: 'UPDATE', recordId: '1' });
    sample.backend.emit({ topic: 'help_request', type: 'INSERT', recordId: '2' });
    expect(onEvent).toHaveBeenCalledTimes(1);
    unsubscribe();
    sample.backend.emit({ topic: 'occurrence', type: 'UPDATE', recordId: '3' });
    expect(onEvent).toHaveBeenCalledTimes(1);
  });

  it('lists notifications created by help requests and marks them read', async () => {
    const sample = createSampleFamily({ clock });
    const useCases = createUseCases(sample.backend);
    sample.backend.activeChildId = sample.children.lia;
    const occurrence = [...sample.backend.occurrences.values()][0];
    await useCases.help.requestHelp.execute({ occurrenceId: occurrence?.id ?? '' });

    const list = await useCases.alerts.listNotifications.execute({});
    const notification = list.success ? list.data[0] : undefined;
    expect(notification?.kind).toBe('HELP_REQUESTED');
    await useCases.alerts.markNotificationRead.execute({ notificationId: notification?.id ?? '' });
    expect(notification?.readAt).toBeDefined();
  });
});
