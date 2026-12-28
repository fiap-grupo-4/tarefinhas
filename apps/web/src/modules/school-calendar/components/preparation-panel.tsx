'use client';

import type { SchoolEvent } from '@app/domain';
import { t, type MessageKey } from '@app/i18n';
import { Banner, Button, Heading, Surface } from '@app/ui-web';
import { useEffect, useRef, useState } from 'react';
import { errorMessage, QueryState, sharedStyles } from '@/shared';
import { preparationSteps } from '../agenda-rules';
import { familyToday, formatShortDay } from '../dates';
import { eventTypes } from '../event-types';
import {
  useCreatePreparation,
  useExistingPreparation,
  type PreparationTask,
} from '../view-models/use-preparation';
import { ChoiceRow } from './choice-row';

export function PreparationPanel({
  event,
  childName,
  onDone,
}: {
  event: SchoolEvent;
  childName: string;
  onDone: (message?: string) => void;
}) {
  const existing = useExistingPreparation(event.id);
  const [left, setLeft] = useState<string[]>([]);
  const question = useRef<HTMLDivElement>(null);
  // The panel replaces what had the focus, so it takes it over.
  useEffect(() => {
    question.current?.focus();
  }, []);
  const preparation = useCreatePreparation(event, ({ created, failed }) => {
    if (failed.length === 0) {
      onDone(t('parents.agenda.tasksCreated', { titles: created.join(', ') }));
    }
  });
  const steps = preparationSteps(event, familyToday()).map(({ id, day }) => ({
    day,
    title: t(`parents.agenda.steps.${id}` as MessageKey),
  }));
  const { result } = preparation;
  const typeName = eventTypes[event.type].label;

  function toggle(title: string) {
    setLeft((current) =>
      current.includes(title) ? current.filter((other) => other !== title) : [...current, title],
    );
  }

  return (
    <Surface padding={5}>
      <div className={sharedStyles.stack}>
        <p className={sharedStyles.text}>
          {t('parents.agenda.savedLine', {
            type: typeName,
            kid: childName,
            date: formatShortDay(event.day),
          })}
        </p>
        <div ref={question} tabIndex={-1}>
          <Heading level={2}>
            {t('parents.agenda.prepareTitle', { type: typeName.toLowerCase() })}
          </Heading>
        </div>
        <p className={sharedStyles.muted}>{t('parents.agenda.prepareHint')}</p>
        <QueryState query={existing}>
          {(titles) => {
            const chosen: PreparationTask[] = steps.filter(
              ({ title }) => !titles.includes(title) && !left.includes(title),
            );
            return (
              <>
                <ul className={sharedStyles.list}>
                  {steps.map(({ title, day }) => (
                    <li key={title}>
                      <ChoiceRow
                        title={title}
                        details={
                          titles.includes(title)
                            ? t('parents.agenda.alreadyCreated')
                            : formatShortDay(day)
                        }
                        checked={titles.includes(title) || !left.includes(title)}
                        disabled={preparation.pending || titles.includes(title)}
                        onToggle={() => toggle(title)}
                      />
                    </li>
                  ))}
                </ul>
                {result && result.failed.length > 0 ? (
                  <>
                    {result.created.length > 0 ? (
                      <Banner
                        tone="success"
                        message={t('parents.agenda.tasksCreated', {
                          titles: result.created.join(', '),
                        })}
                      />
                    ) : null}
                    <Banner
                      tone="danger"
                      message={t('parents.agenda.tasksFailed', {
                        titles: result.failed.join(', '),
                      })}
                    />
                  </>
                ) : null}
                {preparation.failure ? (
                  <Banner tone="danger" message={errorMessage(preparation.failure)} />
                ) : null}
                <div className={sharedStyles.actions}>
                  <Button
                    label={t('parents.agenda.createTasks', { count: chosen.length })}
                    disabled={chosen.length === 0}
                    loading={preparation.pending}
                    onPress={() => preparation.create(chosen)}
                  />
                  <Button
                    variant="secondary"
                    label={t('parents.agenda.notNow')}
                    disabled={preparation.pending}
                    onPress={() => onDone()}
                  />
                </div>
              </>
            );
          }}
        </QueryState>
      </div>
    </Surface>
  );
}
