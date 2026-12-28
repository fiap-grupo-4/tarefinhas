'use client';

import { t } from '@app/i18n';
import { Button } from '@app/ui-web';
import type { HelpRequestSummary } from '@app/application';
import { errorMessage, QueryState, sharedStyles } from '@/shared';
import { minutesSince } from '../view-models/calendar';
import { useAnswerHelp, useOpenHelpRequests } from '../view-models/use-help';
import { useState } from 'react';
import styles from '../dashboard.module.css';

export function HelpRequests({ now }: { now: Date }) {
  const requests = useOpenHelpRequests();
  const answer = useAnswerHelp();
  const [message, setMessage] = useState<string>();

  function respond(request: HelpRequestSummary, nextAnswer: 'ON_THE_WAY' | 'RESOLVED') {
    setMessage(undefined);
    answer.mutate(
      { helpRequestId: request.id, answer: nextAnswer },
      {
        onSuccess: () =>
          setMessage(
            nextAnswer === 'RESOLVED'
              ? t('parents.panel.helpResolved')
              : t('parents.panel.helpAnswered', { name: request.childNickname }),
          ),
      },
    );
  }

  return (
    <section aria-labelledby="panel-help-title" className={sharedStyles.stack}>
      <h2 id="panel-help-title">{t('parents.panel.askedHelp')}</h2>
      <div role="status" aria-live="polite">
        {message ? <p>{message}</p> : null}
      </div>
      {answer.isError ? <p role="alert">{errorMessage(answer.error)}</p> : null}
      <QueryState
        query={requests}
        isEmpty={(list) => list.length === 0}
        empty={<p className={sharedStyles.muted}>{t('parents.panel.noHelp')}</p>}
      >
        {(list) => (
          <ul className={styles.helpList}>
            {list.map((request) => (
              <li key={request.id}>
                <p>
                  <strong>
                    {t('parents.panel.helpAsked', {
                      name: request.childNickname,
                      task: request.taskTitle,
                    })}
                  </strong>{' '}
                  <span className={sharedStyles.muted}>
                    {t('parents.panel.whenAgo', {
                      minutes: minutesSince(request.createdAt, now),
                    })}
                  </span>
                </p>
                <div className={styles.helpActions}>
                  {request.status === 'OPEN' ? (
                    <Button
                      label={t('parents.panel.onMyWay')}
                      disabled={answer.isPending}
                      onPress={() => respond(request, 'ON_THE_WAY')}
                    />
                  ) : null}
                  <Button
                    variant="secondary"
                    label={t('parents.panel.resolved')}
                    disabled={answer.isPending}
                    onPress={() => respond(request, 'RESOLVED')}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </QueryState>
    </section>
  );
}
