'use client';

import type { Child, DaySummary } from '@app/domain';
import { t } from '@app/i18n';
import { Avatar, Surface } from '@app/ui-web';
import type { UseQueryResult } from '@tanstack/react-query';
import { QueryState, sharedStyles } from '@/shared';
import { childSummary } from '../view-models/week';
import { WeekTable } from './week-table';
import styles from '../dashboard.module.css';

export function ChildWeekCard({
  child,
  week,
  today,
}: {
  child: Child;
  week: UseQueryResult<{ days: DaySummary[] }, Error>;
  today: string;
}) {
  return (
    <Surface padding={4}>
      <div className={styles.childHeader}>
        <div className={sharedStyles.identity}>
          <Avatar name={child.nickname} />
          <h2>{child.nickname}</h2>
        </div>
        {week.data ? (
          <span className={sharedStyles.muted}>
            {t('parents.panel.childSummary', childSummary(week.data.days))}
          </span>
        ) : null}
      </div>
      <QueryState query={week}>
        {({ days }) => (
          <WeekTable childId={child.id} childName={child.nickname} days={days} today={today} />
        )}
      </QueryState>
    </Surface>
  );
}
