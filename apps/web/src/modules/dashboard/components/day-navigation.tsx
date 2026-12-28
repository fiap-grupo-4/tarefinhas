'use client';

import { t } from '@app/i18n';
import { Icon } from '@app/ui-web';
import Link from 'next/link';
import { dayLabel } from '../view-models/calendar';
import { dayPath, shiftDay } from '../view-models/day';
import styles from '../dashboard.module.css';

/** Previous and next day are icon links around the date; the names say which day they go to. */
export function DayNavigation({ day, childId }: { day: string; childId: string }) {
  return (
    <div className={styles.dayNav}>
      <Link
        className={styles.iconLink}
        href={dayPath(shiftDay(day, -1), childId)}
        aria-label={t('parents.day.prevDay')}
      >
        <Icon name="arrow-left" />
      </Link>
      <span role="status" aria-live="polite" className={styles.dayLabel}>
        {dayLabel(day)}
      </span>
      <Link
        className={styles.iconLink}
        href={dayPath(shiftDay(day, 1), childId)}
        aria-label={t('parents.day.nextDay')}
      >
        <Icon name="arrow-right" />
      </Link>
    </div>
  );
}
