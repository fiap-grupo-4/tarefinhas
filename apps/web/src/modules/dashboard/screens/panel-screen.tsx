'use client';

import { addDays, startOfWeek } from '@app/domain';
import { t } from '@app/i18n';
import { Button, EmptyState, Icon } from '@app/ui-web';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useState } from 'react';
import { Failure, Page, QueryState, sharedStyles, useSimpleMode } from '@/shared';
import { ChildWeekCard } from '../components/child-week-card';
import { HelpRequests } from '../components/help-requests';
import { SchoolEvents } from '../components/school-events';
import { TotalCard } from '../components/total-card';
import { WeekNav } from '../components/week-nav';
import styles from '../dashboard.module.css';
import { isIsoDay, localDay, weekRangeLabel } from '../view-models/calendar';
import { useConfirmationCount, useFamilyChildren } from '../view-models/use-family-data';
import { useOpenHelpRequests } from '../view-models/use-help';
import { useNow } from '../view-models/use-now';
import { useChildrenWeeks } from '../view-models/use-week';
import { weekTotals } from '../view-models/week';

const UNKNOWN = '–';

/** The week in the URL, as the Sunday that starts it. Anything but one valid day shows the current week. */
function weekFromQuery(values: string[]): string | undefined {
  const [value] = values;
  return values.length === 1 && value !== undefined && isIsoDay(value)
    ? startOfWeek(value)
    : undefined;
}

export function PanelScreen() {
  const now = useNow();
  const today = localDay(now);
  // The week is in the URL, so Back from a day returns to the same week. Without it, the page
  // follows the turn of the week.
  const router = useRouter();
  const pathname = usePathname();
  const showWeek = (week: string | undefined) =>
    router.replace(
      week === undefined || week === startOfWeek(today) ? pathname : `${pathname}?semana=${week}`,
    );
  const chosenWeek = weekFromQuery(useSearchParams().getAll('semana'));
  const weekOf = chosenWeek ?? startOfWeek(today);
  const [shownIndex, setShownIndex] = useState(0);
  const simple = useSimpleMode();
  const children = useFamilyChildren();
  const family = children.data ?? [];
  const weeks = useChildrenWeeks(
    family.map((child) => child.id),
    weekOf,
  );
  const queue = useConfirmationCount();
  const help = useOpenHelpRequests();
  const weekEnd = addDays(weekOf, 6);
  const isCurrentWeek = weekOf === startOfWeek(today);
  const weeksReady = weeks.length > 0 && weeks.every((week) => week.isSuccess);
  const totals = weekTotals(
    weeks.map((week) => week.data?.days ?? []),
    today,
  );
  const shownChild = family.length > 0 ? family[shownIndex % family.length] : undefined;
  const childNames = new Map(family.map((child) => [child.id, child.nickname]));
  const range = weekRangeLabel(weekOf, weekEnd);
  const waitingCount = queue.data?.length ?? 0;
  const reviewLabel =
    waitingCount === 1
      ? t('parents.panel.reviewOne')
      : t('parents.panel.reviewMany', { count: waitingCount });
  const reviewLink = (
    <Link className={sharedStyles.link} href="/confirmacoes">
      {t('parents.panel.review')}
      <span className={sharedStyles.srOnly}> {reviewLabel}</span>
    </Link>
  );
  const doneLabel = isCurrentWeek
    ? t('parents.panel.totalDoneThisWeek')
    : t('parents.panel.totalDoneWeek', { range });
  const pendingLabel =
    totals.pendingScope === 'today'
      ? t('parents.panel.totalPendingToday')
      : t('parents.panel.totalPendingWeek', { range });

  return (
    <Page title={t('parents.titles.panel')}>
      <div className={sharedStyles.stack}>
        <div className={sharedStyles.actions}>
          <WeekNav
            weekOf={weekOf}
            weekEnd={weekEnd}
            isCurrentWeek={isCurrentWeek}
            onChange={(days) => showWeek(addDays(weekOf, days))}
            onCurrent={() => showWeek(undefined)}
          />
          <Link className={styles.primaryLink} href="/tarefas/nova">
            <Icon name="plus" size={20} />
            {t('parents.panel.newTask')}
          </Link>
        </div>

        <HelpRequests now={now} />

        <QueryState
          query={children}
          isEmpty={(list) => list.length === 0}
          empty={
            <EmptyState
              title={t('parents.children.empty')}
              description={t('parents.children.emptyHint')}
            />
          }
        >
          {() => (
            <div className={styles.columns}>
              <div className={sharedStyles.stack}>
                <div className={styles.stats}>
                  <TotalCard
                    tone="vanilla"
                    value={queue.isSuccess ? queue.data.length : UNKNOWN}
                    label={t('parents.panel.totalWaiting')}
                    action={waitingCount > 0 ? reviewLink : undefined}
                  />
                  {simple ? null : (
                    <>
                      <TotalCard
                        tone="mint"
                        value={weeksReady ? totals.done : UNKNOWN}
                        label={doneLabel}
                      />
                      <TotalCard
                        tone="lavender"
                        value={weeksReady ? totals.pending : UNKNOWN}
                        label={pendingLabel}
                      />
                      <TotalCard
                        tone="sky"
                        value={help.isSuccess ? help.data.length : UNKNOWN}
                        label={t('parents.panel.totalHelp')}
                      />
                    </>
                  )}
                </div>
                {queue.isError ? (
                  <Failure cause={queue.error} onRetry={() => queue.refetch()} />
                ) : null}

                {simple && shownChild ? (
                  <ChildWeekCard
                    child={shownChild}
                    week={weeks[shownIndex % family.length]!}
                    today={today}
                  />
                ) : (
                  family.map((child, index) => (
                    <ChildWeekCard
                      key={child.id}
                      child={child}
                      week={weeks[index]!}
                      today={today}
                    />
                  ))
                )}
                {simple ? (
                  <Button
                    variant="secondary"
                    label={t('parents.panel.nextChild')}
                    onPress={() => setShownIndex((index) => index + 1)}
                  />
                ) : null}
              </div>

              {simple ? null : (
                <aside className={sharedStyles.stack}>
                  <SchoolEvents from={today} to={addDays(today, 6)} childNames={childNames} />
                </aside>
              )}
            </div>
          )}
        </QueryState>
      </div>
    </Page>
  );
}
