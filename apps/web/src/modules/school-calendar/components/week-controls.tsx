'use client';

import { addDays, type Child, type IsoDate } from '@app/domain';
import { t } from '@app/i18n';
import { IconButton, SegmentedControl } from '@app/ui-web';
import { formatShortDay } from '../dates';
import styles from './agenda.module.css';

const ALL_CHILDREN = '';

export function WeekControls({
  childList,
  childFilter,
  onFilterChange,
  weekStart,
  onWeekChange,
}: {
  childList: Child[];
  childFilter: string;
  onFilterChange: (childId: string) => void;
  weekStart: IsoDate;
  onWeekChange: (weekStart: IsoDate) => void;
}) {
  return (
    <div className={styles.toolbar}>
      <div className={styles.pills}>
        <SegmentedControl
          label={t('parents.agenda.filterLabel')}
          value={childFilter}
          options={[
            { value: ALL_CHILDREN, label: t('parents.agenda.filterAll') },
            ...childList.map((child) => ({ value: child.id, label: child.nickname })),
          ]}
          onValueChange={onFilterChange}
        />
      </div>
      <div className={styles.week}>
        <IconButton
          iconName="arrow-left"
          accessibilityLabel={t('parents.agenda.previousWeek')}
          onPress={() => onWeekChange(addDays(weekStart, -7))}
        />
        <strong role="status">
          {t('parents.agenda.weekRange', {
            from: formatShortDay(weekStart),
            to: formatShortDay(addDays(weekStart, 6)),
          })}
        </strong>
        <IconButton
          iconName="arrow-right"
          accessibilityLabel={t('parents.agenda.nextWeek')}
          onPress={() => onWeekChange(addDays(weekStart, 7))}
        />
      </div>
    </div>
  );
}
