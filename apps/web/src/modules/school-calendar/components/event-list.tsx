'use client';

import type { Child, SchoolEvent } from '@app/domain';
import { canGeneratePreparationTasks } from '@app/domain';
import { t } from '@app/i18n';
import { Button, Heading, Icon, IconButton, Surface } from '@app/ui-web';
import { sharedStyles } from '@/shared';
import { formatDayHeading } from '../dates';
import { eventTypes } from '../event-types';
import styles from './agenda.module.css';

export interface EventActions {
  onEdit: (event: SchoolEvent) => void;
  onDelete: (event: SchoolEvent) => void;
  onPrepare: (event: SchoolEvent) => void;
}

/** The events of the week, grouped by day. Without `actions` they are only shown. */
export function EventList({
  events,
  childList,
  today,
  actions,
}: {
  events: SchoolEvent[];
  childList: Child[];
  today: string;
  actions?: EventActions | undefined;
}) {
  const days = [...new Set(events.map((event) => event.day))];
  const nickname = (childId: string) =>
    childList.find((child) => child.id === childId)?.nickname ?? '';

  return days.map((day) => (
    <section key={day} className={`${sharedStyles.stack} ${styles.day}`}>
      <Heading level={2}>{formatDayHeading(day)}</Heading>
      <ul className={sharedStyles.list}>
        {events
          .filter((event) => event.day === day)
          .map((event) => {
            const type = eventTypes[event.type];
            const name = event.title;
            return (
              <li key={event.id} data-event={event.id}>
                <Surface padding={4} tone={type.tone}>
                  <div className={styles.event}>
                    <span className={`${styles.tile} ${styles[type.tone]}`} aria-hidden="true">
                      <Icon name={type.icon} size={24} />
                    </span>
                    <div className={styles.text}>
                      <strong>{name}</strong>
                      <span className={sharedStyles.muted}>
                        {nickname(event.childId)} · {event.startTime ?? t('parents.agenda.allDay')}
                      </span>
                    </div>
                    <span className={`${styles.pill} ${styles[type.tone]}`}>
                      <Icon name={type.icon} size={18} />
                      {type.label}
                    </span>
                    {actions ? (
                      <div className={sharedStyles.actions}>
                        {canGeneratePreparationTasks(event) && event.day >= today ? (
                          <span data-action="prepare">
                            <Button
                              variant="secondary"
                              iconName="list"
                              label={t('parents.agenda.prepare')}
                              accessibilityLabel={t('parents.agenda.prepareNamed', { name })}
                              onPress={() => actions.onPrepare(event)}
                            />
                          </span>
                        ) : null}
                        <span data-action="edit">
                          <IconButton
                            iconName="pencil"
                            accessibilityLabel={t('parents.agenda.editNamed', { name })}
                            onPress={() => actions.onEdit(event)}
                          />
                        </span>
                        <IconButton
                          iconName="trash"
                          accessibilityLabel={t('parents.agenda.deleteNamed', { name })}
                          onPress={() => actions.onDelete(event)}
                        />
                      </div>
                    ) : null}
                  </div>
                </Surface>
              </li>
            );
          })}
      </ul>
    </section>
  ));
}
