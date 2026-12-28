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
              disabled={pending}
              onPress={() => onAnswer('ON_THE_WAY')}
            />
          ) : null}
          <Button
            label={t('parents.help.resolved')}
            disabled={pending}
            onPress={() => onAnswer('RESOLVED')}
          />
        </div>
      </article>
    </Surface>
  );
}
