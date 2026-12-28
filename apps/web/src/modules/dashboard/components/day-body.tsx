'use client';

import type { Child } from '@app/domain';
import { t } from '@app/i18n';
import { Button, Surface } from '@app/ui-web';
import { useRef, useState } from 'react';
import { QueryState, sharedStyles, useRecoverFocus } from '@/shared';
import {
  allDayEntries,
  countDayStates,
  dayEvents,
  dayOccurrences,
  dayStateLine,
  schoolEventKindKeys,
  type DayOccurrence,
} from '../view-models/day';
import { useDayEntries, useDayHelpRequests } from '../view-models/use-day';
import { periods, type Period } from '@app/domain';
import { ChildPicker } from './child-picker';
import { DayNavigation } from './day-navigation';
import { DayOccurrenceRow } from './day-occurrence-row';
import styles from '../dashboard.module.css';
import { timeOf } from '../view-models/calendar';

export function DayBody({
  day,
  child,
  family,
  simple,
  onPickChild,
}: {
  day: string;
  child: Child;
  family: Child[];
  simple: boolean;
  onPickChild: (childId: string) => void;
}) {
  const entries = useDayEntries(child.id, day);
  return (
    <div className={styles.layout}>
      <DayNavigation day={day} childId={child.id} />
      <ChildPicker family={family} selectedId={child.id} onPick={onPickChild} />
      <QueryState query={entries}>
        {(view) => {
          const list = allDayEntries(view.periods);
          const groups = dayOccurrences(list);
          const states = countDayStates(Object.values(groups).flat());
          return (
            <>
              <p className={sharedStyles.muted}>{dayStateLine(states)}</p>
              <DayPeriods childId={child.id} groups={groups} simple={simple} />
              <section aria-labelledby="day-events-title" className={styles.section}>
                <h2 id="day-events-title">{t('parents.day.schoolEvents')}</h2>
                {dayEvents(list).length === 0 ? (
                  <p className={sharedStyles.muted}>{t('parents.day.noSchoolEvents')}</p>
                ) : (
                  <ul className={styles.eventList}>
                    {dayEvents(list).map((event) => (
                      <li key={event.id}>
                        <Surface padding={3}>
                          <strong>{event.title}</strong>
                          {event.schoolEventType ? (
                            <span className={sharedStyles.muted}>
                              {' · '}
                              {t(schoolEventKindKeys[event.schoolEventType])}
                            </span>
                          ) : null}
                        </Surface>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              <DayHelps childId={child.id} childName={child.nickname} day={day} />
            </>
          );
        }}
      </QueryState>
    </div>
  );
}

/** Full mode shows the three periods; simple mode shows one at a time. */
function DayPeriods({
  childId,
  groups,
  simple,
}: {
  childId: string;
  groups: Record<Period, DayOccurrence[]>;
  simple: boolean;
}) {
  // The period belongs to the child it was picked for, so another child starts again at the first one
  // without remounting the child picker, which keeps the focus where the person put it.
  const [pick, setPick] = useState({ childId, index: 0 });
  const index = pick.childId === childId ? pick.index : 0;
  const shown = simple ? [periods[index]!] : periods;
  const navRef = useRef<HTMLDivElement>(null);
  const markPress = useRecoverFocus(navRef, index);
  return (
    <>
      {simple ? (
        <div ref={navRef} className={styles.weekNav}>
          <Button
            variant="secondary"
            label={t('parents.day.prevPeriod')}
            disabled={index === 0}
            onPress={() => {
              markPress();
              setPick({ childId, index: index - 1 });
            }}
          />
          <span role="status" aria-live="polite">
            {t('parents.day.periodOf', { current: index + 1, total: periods.length })}
          </span>
          <Button
            variant="secondary"
            label={t('parents.day.nextPeriod')}
            disabled={index === periods.length - 1}
            onPress={() => {
              markPress();
              setPick({ childId, index: index + 1 });
            }}
          />
        </div>
      ) : null}
      {shown.map((period) => (
        <section key={period} aria-labelledby={`day-period-${period}`} className={styles.period}>
          <h2 id={`day-period-${period}`}>{t(`parents.day.periodName.${period}`)}</h2>
          {groups[period].length === 0 ? (
            <p className={sharedStyles.muted}>{t('parents.day.emptyPeriod')}</p>
          ) : (
            <ul className={styles.occurrenceList}>
              {groups[period].map((item) => (
                <DayOccurrenceRow key={item.id} item={item} />
              ))}
            </ul>
          )}
        </section>
      ))}
    </>
  );
}

function DayHelps({
  childId,
  childName,
  day,
}: {
  childId: string;
  childName: string;
  day: string;
}) {
  const helps = useDayHelpRequests(childId, day);
  return (
    <section aria-labelledby="day-help-title" className={styles.section}>
      <h2 id="day-help-title">{t('parents.day.helpRequests')}</h2>
      <QueryState
        query={helps}
        isEmpty={(list) => list.length === 0}
        empty={<p className={sharedStyles.muted}>{t('parents.day.noHelpRequests')}</p>}
      >
        {(list) => (
          <ul className={styles.helpList}>
            {list.map((request) => (
              <li key={request.id}>
                <Surface tone="sky" padding={3}>
                  {t('parents.day.helpAt', { name: childName, time: timeOf(request.createdAt) })}
                  {' · '}
                  {t(`parents.day.helpStatus.${request.status}`)}
                </Surface>
              </li>
            ))}
          </ul>
        )}
      </QueryState>
    </section>
  );
}
