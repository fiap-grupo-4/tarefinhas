'use client';

import type { HelpRequestSummary } from '@app/application';
import { t } from '@app/i18n';
import { Button, Icon, Surface } from '@app/ui-web';
import { useEffect, useRef, useState } from 'react';
import { errorMessage, QueryState, sharedStyles } from '@/shared';
import { minutesSince } from '../view-models/calendar';
import { useAnswerHelp, useOpenHelpRequests } from '../view-models/use-help';
import styles from '../dashboard.module.css';

/** The help banner: it only appears while a child waits for an answer. */
export function HelpRequests({ now }: { now: Date }) {
  const requests = useOpenHelpRequests();
  const answer = useAnswerHelp();
  const [message, setMessage] = useState<string>();
  const [failure, setFailure] = useState<{ requestId: string; message: string }>();
  const messageRef = useRef<HTMLParagraphElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);

  // The button of an answered request leaves the screen, so the focus moves to what was said.
  useEffect(() => {
    if (message) messageRef.current?.focus();
  }, [message]);

  // A failed answer keeps its button on screen: the focus goes to the error, so it is not lost.
  useEffect(() => {
    if (failure) errorRef.current?.focus();
  }, [failure]);

  // The failure belongs to its request: answering another one does not erase it.
  async function respond(request: HelpRequestSummary, nextAnswer: 'ON_THE_WAY' | 'RESOLVED') {
    if (answer.isPending) return;
    setMessage(undefined);
    try {
      await answer.mutateAsync({ helpRequestId: request.id, answer: nextAnswer });
      setFailure((current) => (current?.requestId === request.id ? undefined : current));
      setMessage(
        nextAnswer === 'RESOLVED'
          ? t('parents.panel.helpResolved')
          : t('parents.panel.helpAnswered', { name: request.childNickname }),
      );
    } catch (cause) {
      setFailure({ requestId: request.id, message: errorMessage(cause) });
    }
  }

  return (
    <div className={sharedStyles.stack}>
      {message ? (
        <p role="status" tabIndex={-1} ref={messageRef}>
          {message}
        </p>
      ) : null}
      {failure ? (
        <p role="alert" tabIndex={-1} ref={errorRef} className={sharedStyles.muted}>
          {failure.message}
        </p>
      ) : null}
      <QueryState query={requests} isEmpty={(list) => list.length === 0} empty={null}>
        {(list) => (
          <ul className={styles.helpList}>
            {list.map((request) => {
              const label = { task: request.taskTitle, name: request.childNickname };
              return (
                <li key={request.id}>
                  <Surface tone="sky" padding={4}>
                    <div className={styles.helpBanner}>
                      <div className={styles.helpText}>
                        <span className={styles.iconTile} aria-hidden="true">
                          <Icon name="bell" size={24} />
                        </span>
                        <p>
                          <strong>{t('parents.panel.helpAsked', label)}</strong>{' '}
                          <span className={sharedStyles.muted}>
                            {t('parents.panel.whenAgo', {
                              minutes: minutesSince(request.createdAt, now),
                            })}
                          </span>
                        </p>
                      </div>
                      <div className={styles.helpActions}>
                        {request.status === 'OPEN' ? (
                          <Button
                            label={t('parents.panel.onMyWay')}
                            accessibilityLabel={t('parents.panel.onMyWayFor', label)}
                            busy={answer.isPending}
                            onPress={() => respond(request, 'ON_THE_WAY')}
                          />
                        ) : null}
                        <Button
                          variant="secondary"
                          label={t('parents.panel.resolved')}
                          accessibilityLabel={t('parents.panel.resolvedFor', label)}
                          busy={answer.isPending}
                          onPress={() => respond(request, 'RESOLVED')}
                        />
                      </div>
                    </div>
                  </Surface>
                </li>
              );
            })}
          </ul>
        )}
      </QueryState>
    </div>
  );
}
