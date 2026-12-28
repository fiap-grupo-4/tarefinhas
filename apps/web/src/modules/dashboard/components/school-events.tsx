'use client';

import type { SchoolEvent } from '@app/domain';
import { t } from '@app/i18n';
import { Surface } from '@app/ui-web';
import { QueryState, sharedStyles } from '@/shared';
import { dayLabel } from '../view-models/calendar';
import { useSchoolEvents } from '../view-models/use-family-data';
import styles from '../dashboard.module.css';

export function SchoolEvents({
  from,
  to,
  childNames,
}: {
  from: string;
  to: string;
  childNames: Map<string, string>;
}) {
  const events = useSchoolEvents(from, to);
  return (
    <Surface tone="sky" padding={4}>
      <section aria-labelledby="panel-school-title" className={sharedStyles.stack}>
        <h2 id="panel-school-title">{t('parents.panel.schoolAgenda')}</h2>
        <QueryState
          query={events}
          isEmpty={(list) => list.length === 0}
          empty={<p className={sharedStyles.muted}>{t('parents.panel.noEvents')}</p>}
        >
          {(list) => (
            <ul className={styles.eventList}>
              {list.map((event: SchoolEvent) => (
                <li key={event.id}>
                  <strong>{t('parents.panel.schoolEvent', { title: event.title })}</strong>
                  <br />
                  <span className={sharedStyles.muted}>
                    {childNames.get(event.childId) ?? ''} · {dayLabel(event.day)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </section>
    </Surface>
  );
}
