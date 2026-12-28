import {
  addDays,
  businessRules,
  buildDailyDigest,
  DomainError,
  fail,
  guardianPushFor,
  isDigestDue,
  localDateIn,
  localHourIn,
  localTimeIn,
  notificationFor,
  ok,
  type Result,
} from '@app/domain';
import { t } from '@app/i18n';
import type { Actor } from '../../../shared/actor';
import type { Clock } from '../../../shared/clock';
import type { DomainEvents } from '../../../shared/events';
import type { PushGateway, PushMessage } from '../push-gateway';
import type {
  AlertsRepository,
  DigestRecipient,
  PushPlatform,
} from '../repositories/alerts-repository';

export function createAlertsUseCases(deps: {
  repository: AlertsRepository;
  push: PushGateway;
  clock: Clock;
  /** Failures that are absorbed so the rest of the work goes on. */
  onError: (error: unknown, context: string) => void;
}) {
  const { repository, push } = deps;

  async function pushToGuardians(
    familyId: string,
    tokens: { guardianId: string; token: string }[],
    message: Omit<PushMessage, 'to' | 'silent'>,
  ) {
    if (tokens.length === 0) return;
    const silenceFor = await quietHoursFor(familyId);
    await push.send(
      tokens.map(({ guardianId, token }) => ({
        to: token,
        ...message,
        ...silenceFor(guardianId),
      })),
    );
  }

  // Quiet hours only mute. When they cannot be judged the push goes with sound, never lost.
  async function quietHoursFor(familyId: string) {
    try {
      const { timezone, quietHours } = await repository.guardianQuietHours(familyId);
      const localTime = localTimeIn(timezone, deps.clock.now());
      return (guardianId: string) =>
        guardianPushFor({ quietHours: quietHours.get(guardianId) ?? null, localTime });
    } catch (error) {
      deps.onError(error, 'quiet-hours');
      return () => ({ silent: false });
    }
  }

  async function notifyGuardians(
    familyId: string,
    kind: 'HELP_REQUESTED',
    message: { title: string; body: string },
    payload: Record<string, string>,
  ) {
    const guardianIds = await repository.guardianIds(familyId);
    await repository.insertNotifications(
      guardianIds.map((guardianId) => ({ familyId, guardianId, kind, payload })),
    );
    const tokens = await repository.guardianTokens(familyId);
    await pushToGuardians(familyId, tokens, { ...message, data: payload });
  }

  async function notifyChild(
    familyId: string,
    childId: string,
    kind: 'HELP_ANSWERED' | 'OCCURRENCE_APPROVED' | 'OCCURRENCE_RETURNED',
    message: { title: string; body: string },
    payload: Record<string, string>,
  ) {
    await repository.insertNotifications([{ familyId, childId, kind, payload }]);
    const tokens = await repository.childTokens(childId);
    await push.send(tokens.map((token) => ({ to: token, ...message, data: payload })));
  }

  async function sendDigest(recipient: DigestRecipient, now: Date): Promise<boolean> {
    if (!isDigestDue(recipient.digestTime, localHourIn(recipient.timezone, now))) return false;
    const today = localDateIn(recipient.timezone, now);
    const content = await repository.digestContent(
      recipient.familyId,
      today,
      addDays(today, businessRules.digest.schoolEventsLookaheadDays),
    );
    const digest = buildDailyDigest(content);
    if (
      !digest ||
      !(await repository.markDigestSent(recipient.guardianId, recipient.familyId, today))
    ) {
      return false;
    }

    // The claim above keeps concurrent runs from sending twice; a failed delivery gives it back.
    try {
      const payload = {
        confirmations: digest.pendingConfirmations,
        redemptions: digest.redemptionsToDeliver,
        events: digest.upcomingSchoolEvents.length,
      };
      const tokens = await repository.guardianTokens(recipient.familyId, recipient.guardianId);
      await repository.insertNotifications([
        {
          familyId: recipient.familyId,
          guardianId: recipient.guardianId,
          kind: 'DAILY_DIGEST',
          payload,
        },
      ]);
      await pushToGuardians(recipient.familyId, tokens, {
        title: t('notifications.dailyDigest.title'),
        body: t('notifications.dailyDigest.body', payload),
      });
    } catch (error) {
      await repository.releaseDigest(recipient.guardianId, today);
      throw error;
    }
    return true;
  }

  return {
    async registerPushToken(
      actor: Actor,
      input: { token: string; platform: PushPlatform },
    ): Promise<Result<void, DomainError>> {
      if (actor.role === 'GUARDIAN') {
        await repository.savePushToken({
          familyId: actor.familyId,
          guardianId: actor.guardianId,
          ...input,
        });
        return ok(undefined);
      }
      if (actor.role === 'CHILD') {
        await repository.savePushToken({
          familyId: actor.familyId,
          childDeviceId: actor.deviceId,
          ...input,
        });
        return ok(undefined);
      }
      return fail(new DomainError('FORBIDDEN', 'Only family profiles can register devices'));
    },

    async onHelpRequested(event: DomainEvents['HelpRequested']) {
      const decision = notificationFor('HELP_REQUESTED', { childInFocusMode: false });
      if (decision.audience !== 'GUARDIANS') return;
      const [child, task] = await Promise.all([
        repository.childNickname(event.childId),
        repository.occurrenceTitle(event.occurrenceId),
      ]);
      await notifyGuardians(
        event.familyId,
        'HELP_REQUESTED',
        {
          title: t('notifications.helpRequested.title'),
          body: t('notifications.helpRequested.body', { child: child ?? '', task: task ?? '' }),
        },
        {
          helpRequestId: event.helpRequestId,
          occurrenceId: event.occurrenceId,
          childId: event.childId,
        },
      );
    },

    async onHelpAnswered(event: DomainEvents['HelpAnswered']) {
      const guardian = (await repository.guardianName(event.guardianId)) ?? '';
      const message =
        event.answer === 'ON_THE_WAY'
          ? {
              title: t('notifications.helpOnTheWay.title'),
              body: t('notifications.helpOnTheWay.body', { guardian }),
            }
          : {
              title: t('notifications.helpResolved.title'),
              body: t('notifications.helpResolved.body'),
            };
      await notifyChild(event.familyId, event.childId, 'HELP_ANSWERED', message, {
        helpRequestId: event.helpRequestId,
        answer: event.answer,
      });
    },

    async onOccurrenceDecided(
      decision: 'APPROVED' | 'RETURNED',
      event: { familyId: string; childId: string; occurrenceId: string },
    ) {
      const policy = notificationFor(
        decision === 'APPROVED' ? 'OCCURRENCE_APPROVED' : 'OCCURRENCE_RETURNED',
        {
          childInFocusMode: false,
        },
      );
      if (policy.audience !== 'CHILD') return;
      const task = (await repository.occurrenceTitle(event.occurrenceId)) ?? '';
      const message =
        decision === 'APPROVED'
          ? {
              title: t('notifications.occurrenceApproved.title'),
              body: t('notifications.occurrenceApproved.body', { task }),
            }
          : {
              title: t('notifications.occurrenceReturned.title'),
              body: t('notifications.occurrenceReturned.body', { task }),
            };
      await notifyChild(
        event.familyId,
        event.childId,
        decision === 'APPROVED' ? 'OCCURRENCE_APPROVED' : 'OCCURRENCE_RETURNED',
        message,
        { occurrenceId: event.occurrenceId },
      );
    },

    async sendDailyDigests(): Promise<{ evaluated: number; sent: number }> {
      const now = deps.clock.now();
      let sent = 0;
      const recipients = await repository.digestRecipients();
      for (const recipient of recipients) {
        try {
          if (await sendDigest(recipient, now)) sent += 1;
        } catch (error) {
          deps.onError(error, 'daily-digest');
        }
      }
      return { evaluated: recipients.length, sent };
    },
  };
}

export type AlertsUseCases = ReturnType<typeof createAlertsUseCases>;
