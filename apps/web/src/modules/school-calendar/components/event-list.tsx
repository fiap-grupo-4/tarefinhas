'use client';

import type { Child, SchoolEvent } from '@app/domain';
import { canGeneratePreparationTasks } from '@app/domain';
import { t } from '@app/i18n';
import { Button, Heading, SchoolEventCard } from '@app/ui-web';
import { sharedStyles } from '@/shared';
import { formatDay, formatShortDay } from '../dates';
import { eventTypeLabels } from '../event-types';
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
      <Heading level={2}>{formatDay(day)}</Heading>
      <ul className={sharedStyles.list}>
        {events
          .filter((event) => event.day === day)
          .map((event) => (
            <li key={event.id} className={sharedStyles.stack}>
              <SchoolEventCard
                title={event.title}
                kindLabel={eventTypeLabels[event.type]}
                description={nickname(event.childId)}
                dateLabel={`${formatShortDay(event.day)} · ${event.startTime ?? t('parents.agenda.allDay')}`}
              />
              {actions ? (
                <div className={sharedStyles.actions}>
                  {canGeneratePreparationTasks(event) && event.day >= today ? (
                    <Button
                      variant="secondary"
                      iconName="list"
                      label={t('parents.agenda.prepare')}
                      accessibilityLabel={t('parents.agenda.prepareNamed', { name: event.title })}
                      onPress={() => actions.onPrepare(event)}
                    />
                  ) : null}
                  <Button
                    variant="secondary"
                    iconName="pencil"
                    label={t('parents.agenda.edit')}
                    accessibilityLabel={t('parents.agenda.editNamed', { name: event.title })}
                    onPress={() => actions.onEdit(event)}
                  />
                  <Button
                    variant="secondary"
                    iconName="trash"
                    label={t('parents.agenda.delete')}
                    accessibilityLabel={t('parents.agenda.deleteNamed', { name: event.title })}
                    onPress={() => actions.onDelete(event)}
                  />
                </div>
              ) : null}
            </li>
          ))}
      </ul>
    </section>
  ));
}
