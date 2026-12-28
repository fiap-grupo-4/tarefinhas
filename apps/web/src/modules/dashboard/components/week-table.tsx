'use client';

import type { DaySummary } from '@app/domain';
import { t } from '@app/i18n';
import Link from 'next/link';
import { sharedStyles } from '@/shared';
import { dayLabel } from '../view-models/calendar';
import { dayPath } from '../view-models/day';
import { weekCells } from '../view-models/week';
import styles from '../dashboard.module.css';

const rows = [
  ['done', 'parents.panel.done'],
  ['waiting', 'parents.panel.waiting'],
  ['notDone', 'parents.panel.notDone'],
] as const;

/** One row per state; a day that has not come yet shows a dash, not a zero. */
export function WeekTable({
  childId,
  childName,
  days,
  today,
}: {
  childId: string;
  childName: string;
  days: DaySummary[];
  today: string;
}) {
  const cells = weekCells(days, today);
  return (
    <div
      role="region"
      aria-label={t('parents.panel.childWeek', { name: childName })}
      tabIndex={0}
      className={styles.tableRegion}
    >
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">
              <span className={sharedStyles.srOnly}>{t('parents.panel.weekPerChild')}</span>
            </th>
            {cells.map((cell) => (
              <th key={cell.day} scope="col">
                <Link
                  href={dayPath(cell.day, childId)}
                  aria-label={t('parents.panel.dayLink', {
                    day: dayLabel(cell.day),
                    name: childName,
                  })}
                  aria-current={cell.isToday ? 'date' : undefined}
                  className={styles.dayHeader}
                >
                  <span aria-hidden="true">
                    {cell.weekday} {cell.dayNumber}
                  </span>
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([state, labelKey]) => (
            <tr key={state}>
              <th scope="row">{t(labelKey)}</th>
              {cells.map((cell) => (
                <td key={cell.day} className={cell.isFuture ? styles.future : undefined}>
                  {cell.isFuture ? (
                    <>
                      <span aria-hidden="true">–</span>
                      <span className={sharedStyles.srOnly}>{t('parents.panel.futureDay')}</span>
                    </>
                  ) : (
                    cell[state]
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
