'use client';

import { iconNames, type IconName } from '@app/icons';
import { t } from '@app/i18n';
import { Icon, StatusPill, Surface } from '@app/ui-web';
import Link from 'next/link';
import { sharedStyles } from '@/shared';
import type { DayOccurrence } from '../view-models/day';
import styles from '../dashboard.module.css';

export function DayOccurrenceRow({ item }: { item: DayOccurrence }) {
  const submitted = item.status === 'SUBMITTED';
  const icon: IconName = iconNames.includes(item.icon as IconName)
    ? (item.icon as IconName)
    : 'check';
  return (
    <li>
      <Surface padding={3}>
        <div className={styles.occurrenceRow}>
          <span className={styles.iconTile} aria-hidden="true">
            <Icon name={icon} size={24} />
          </span>
          <div className={styles.occurrenceText}>
            <strong>{item.title}</strong>
            <span className={sharedStyles.muted}>
              {item.scheduledTime
                ? t('parents.day.combinedFor', { time: item.scheduledTime })
                : t('parents.day.noTime')}
            </span>
          </div>
          <StatusPill status={item.status} label={t(`parents.day.status.${item.status}`)} />
          {submitted ? (
            <Link className={sharedStyles.link} href="/confirmacoes">
              {t('parents.day.openQueue')}
              <span className={sharedStyles.srOnly}> {item.title}</span>
            </Link>
          ) : null}
        </div>
      </Surface>
    </li>
  );
}
