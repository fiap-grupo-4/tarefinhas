'use client';

import type { HelpRequestSummary } from '@app/application';
import type { HelpAnswer } from '@app/domain';
import { t } from '@app/i18n';
import { Button, Surface } from '@app/ui-web';
import { sharedStyles } from '@/shared';
import { timeAgo } from '../view-models/time';
import { IconTile } from './icon-tile';

export function HelpRequestItem({
  request,
  pending,
  onAnswer,
}: {
  request: HelpRequestSummary;
  pending: boolean;
  onAnswer: (answer: HelpAnswer) => void;
}) {
  const waitingForOwner = request.status === 'OPEN';
  // Busy keeps the control focusable, so a press while the answer runs is ignored here as well.
  const answerWith = (value: HelpAnswer) => {
    if (!pending) onAnswer(value);
  };
  return (
    <Surface tone="peach" padding={4}>
      <article className={sharedStyles.row} aria-label={request.taskTitle}>
        <div className={sharedStyles.identity}>
          <IconTile name="circle-help" />
          <div>
            <p className={sharedStyles.text}>
              {t('parents.help.asked', { name: request.childNickname, task: request.taskTitle })}
            </p>
            <p className={sharedStyles.muted}>{timeAgo(request.createdAt)}</p>
          </div>
        </div>
        <div className={sharedStyles.actions}>
          {waitingForOwner ? (
            <Button
              variant="secondary"
              label={t('parents.help.onMyWay')}
              busy={pending}
              onPress={() => answerWith('ON_THE_WAY')}
            />
          ) : null}
          <Button
            label={t('parents.help.resolved')}
            busy={pending}
            onPress={() => answerWith('RESOLVED')}
          />
        </div>
      </article>
    </Surface>
  );
}
