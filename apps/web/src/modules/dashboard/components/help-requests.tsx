'use client';

import type { HelpRequestSummary } from '@app/application';
import { t } from '@app/i18n';
import { Button, Icon, Surface } from '@app/ui-web';
import { useEffect, useRef, useState } from 'react';
import { errorMessage, QueryState, sharedStyles } from '@/shared';
import { minutesSince } from '../view-models/calendar';
import { useAnswerHelp, useOpenHelpRequests } from '../view-models/use-help';
import { useItemCommand } from '../view-models/use-item-command';
import styles from '../dashboard.module.css';

type Answer = 'ON_THE_WAY' | 'RESOLVED';

/** The help banner: it only appears while a child waits for an answer. */
export function HelpRequests({ now }: { now: Date }) {
  const requests = useOpenHelpRequests();
  const answer = useAnswerHelp();
  const { running, failures, run } = useItemCommand();
  const [message, setMessage] = useState<string>();
  const messageRef = useRef<HTMLParagraphElement>(null);

  // The button of an answered request leaves the screen, so the focus moves to what was said.
  useEffect(() => {
    if (message) messageRef.current?.focus();
  }, [message]);

  // Each request has its own command and failure: answering another one does not touch it.
  function respond(request: HelpRequestSummary, nextAnswer: Answer) {
    setMessage(undefined);
    run(
      request.id,
      async () => {
        await answer.mutateAsync({ helpRequestId: request.id, answer: nextAnswer });
        setMessage(
          nextAnswer === 'RESOLVED'
            ? t('parents.panel.helpResolved')
            : t('parents.panel.helpAnswered', { name: request.childNickname }),
        );
      },
      errorMessage,
    );
  }

  return (
    <div className={sharedStyles.stack}>
      {message ? (
        <p role="status" tabIndex={-1} ref={messageRef}>
          {message}
        </p>
      ) : null}
      <QueryState query={requests} isEmpty={(list) => list.length === 0} empty={null}>
        {(list) => (
          <ul className={styles.helpList}>
            {list.map((request) => (
              <HelpRequestItem
                key={request.id}
                request={request}
                now={now}
                busy={running.has(request.id)}
                failure={failures.get(request.id)}
                onAnswer={(nextAnswer) => respond(request, nextAnswer)}
              />
            ))}
          </ul>
        )}
      </QueryState>
    </div>
  );
}

interface HelpRequestItemProps {
  request: HelpRequestSummary;
  now: Date;
  busy: boolean;
  failure: string | undefined;
  onAnswer: (answer: Answer) => void;
}

function HelpRequestItem({ request, now, busy, failure, onAnswer }: HelpRequestItemProps) {
  const label = { task: request.taskTitle, name: request.childNickname };
  const errorRef = useRef<HTMLParagraphElement>(null);

  // A failed answer keeps its card on screen: the focus goes to its error, so it is not lost.
  useEffect(() => {
    if (failure) errorRef.current?.focus();
  }, [failure]);

  return (
    <li>
      <Surface tone="sky" padding={4}>
        <div className={styles.helpBanner}>
          <div className={styles.helpText}>
            <span className={styles.iconTile} aria-hidden="true">
              <Icon name="bell" size={24} />
            </span>
            <p>
              <strong>{t('parents.panel.helpAsked', label)}</strong>{' '}
              <span className={sharedStyles.muted}>
                {t('parents.panel.whenAgo', { minutes: minutesSince(request.createdAt, now) })}
              </span>
            </p>
          </div>
          <div className={styles.helpActions}>
            {request.status === 'OPEN' ? (
              <Button
                label={t('parents.panel.onMyWay')}
                accessibilityLabel={t('parents.panel.onMyWayFor', label)}
                busy={busy}
                onPress={() => onAnswer('ON_THE_WAY')}
              />
            ) : null}
            <Button
              variant="secondary"
              label={t('parents.panel.resolved')}
              accessibilityLabel={t('parents.panel.resolvedFor', label)}
              busy={busy}
              onPress={() => onAnswer('RESOLVED')}
            />
          </div>
        </div>
        {failure ? (
          <p role="alert" tabIndex={-1} ref={errorRef} className={sharedStyles.muted}>
            {failure}
          </p>
        ) : null}
      </Surface>
    </li>
  );
}
