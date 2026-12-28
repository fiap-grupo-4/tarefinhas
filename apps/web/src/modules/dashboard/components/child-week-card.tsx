'use client';

import type { Child, DaySummary } from '@app/domain';
import { t } from '@app/i18n';
import { Avatar } from '@app/ui-web';
import type { UseQueryResult } from '@tanstack/react-query';
import { QueryState, sharedStyles } from '@/shared';
import { WeekTable } from './week-table';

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
    <article className={sharedStyles.stack}>
      <div className={sharedStyles.identity}>
        <Avatar name={child.nickname} />
        <h2>{child.nickname}</h2>
      </div>
      <QueryState query={week}>
        {({ days }) => (
          <WeekTable childId={child.id} childName={child.nickname} days={days} today={today} />
        )}
      </QueryState>
    </article>
  );
}
