'use client';

import { t } from '@app/i18n';
import Link from 'next/link';
import { sharedStyles } from '@/shared';
import { dayLabel } from '../view-models/calendar';
import { dayPath, shiftDay } from '../view-models/day';
import styles from '../dashboard.module.css';

export function DayNavigation({ day, childId }: { day: string; childId: string }) {
  return (
    <div className={styles.weekNav}>
      <Link className={sharedStyles.link} href={dayPath(shiftDay(day, -1), childId)}>
        {t('parents.day.prevDay')}
      </Link>
      <span role="status" aria-live="polite" className={styles.weekLabel}>
        {dayLabel(day)}
      </span>
      <Link className={sharedStyles.link} href={dayPath(shiftDay(day, 1), childId)}>
        {t('parents.day.nextDay')}
      </Link>
    </div>
  );
}
