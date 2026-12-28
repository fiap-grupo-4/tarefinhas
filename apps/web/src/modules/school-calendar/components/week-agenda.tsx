'use client';

import { addDays, startOfWeek, type Child, type IsoDate, type SchoolEvent } from '@app/domain';
import { t } from '@app/i18n';
import { Button, EmptyState } from '@app/ui-web';
import { useState } from 'react';
import { QueryState, sharedStyles, useSimpleMode } from '@/shared';
import { familyToday, formatWeek } from '../dates';
import { useEvents } from '../view-models/use-agenda';
import { EventList, type EventActions } from './event-list';
import { WeekControls } from './week-controls';

export function WeekAgenda({
  childList,
  weekStart,
  onWeekChange,
  actions,
}: {
  childList: Child[];
  weekStart: IsoDate;
  onWeekChange: (weekStart: IsoDate) => void;
  actions: EventActions;
}) {
  const simple = useSimpleMode();
  const [childFilter, setChildFilter] = useState('');
  const [shown, setShown] = useState(0);
  const events = useEvents(weekStart, addDays(weekStart, 6));
  const inFilter = (event: SchoolEvent) => !childFilter || event.childId === childFilter;

  const thisWeek = startOfWeek(familyToday());
  const elsewhere = weekStart !== thisWeek;
  const range = formatWeek(weekStart);

  return (
    <div className={sharedStyles.stack}>
      {simple && elsewhere ? (
        // Simple mode has no week controls, so it names the week and leads back.
        <>
          <p className={sharedStyles.text}>{t('parents.agenda.weekOf', { range })}</p>
          <div>
            <Button
              variant="secondary"
              label={t('parents.agenda.backToThisWeek')}
              onPress={() => onWeekChange(thisWeek)}
            />
          </div>
        </>
      ) : null}
      {simple ? null : (
        <WeekControls
          childList={childList}
          childFilter={childFilter}
          onFilterChange={setChildFilter}
          weekStart={weekStart}
          onWeekChange={onWeekChange}
        />
      )}
      <QueryState query={events}>
        {(week) => {
          const list = week.filter(inFilter);
          if (list.length === 0) {
            return (
              <EmptyState
                title={
                  simple && elsewhere
                    ? t('parents.agenda.emptyWeekOf', { range })
                    : t('parents.agenda.emptyWeek')
                }
                description={t('parents.agenda.emptyHint')}
              />
            );
          }
          if (!simple) {
            return (
              <EventList
                events={list}
                childList={childList}
                today={familyToday()}
                actions={actions}
              />
            );
          }
          return (
            <>
              <EventList
                events={[list[shown % list.length] as SchoolEvent]}
                childList={childList}
                today={familyToday()}
              />
              {list.length > 1 ? (
                <>
                  <p className={sharedStyles.muted}>
                    {elsewhere
                      ? t('parents.agenda.moreInWeek', { count: list.length, range })
                      : t('parents.agenda.moreThisWeek', { count: list.length })}
                  </p>
                  <div>
                    <Button
                      variant="secondary"
                      label={t('parents.agenda.nextEvent')}
                      onPress={() => setShown(shown + 1)}
                    />
                  </div>
                </>
              ) : null}
            </>
          );
        }}
      </QueryState>
    </div>
  );
}
