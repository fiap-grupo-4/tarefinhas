'use client';

import { addDays, startOfWeek } from '@app/domain';
import { t } from '@app/i18n';
import { Button, EmptyState, Stat, Surface } from '@app/ui-web';
import Link from 'next/link';
import { useState } from 'react';
import { Page, QueryState, sharedStyles, useSimpleMode } from '@/shared';
import { ChildWeekCard } from '../components/child-week-card';
import { HelpRequests } from '../components/help-requests';
import { SchoolEvents } from '../components/school-events';
import { WeekNav } from '../components/week-nav';
import styles from '../dashboard.module.css';
import { localDay } from '../view-models/calendar';
import { useConfirmationCount, useFamilyChildren } from '../view-models/use-family-data';
import { useOpenHelpRequests } from '../view-models/use-help';
import { useChildrenWeeks } from '../view-models/use-week';
import { weekTotals } from '../view-models/week';

export function PanelScreen() {
  const [today] = useState(() => localDay(new Date()));
  const [weekOf, setWeekOf] = useState(() => startOfWeek(today));
  const [shownIndex, setShownIndex] = useState(0);
  const [now] = useState(() => new Date());
  const simple = useSimpleMode();
  const children = useFamilyChildren();
  const family = children.data ?? [];
  const weeks = useChildrenWeeks(
    family.map((child) => child.id),
    weekOf,
  );
  const queue = useConfirmationCount();
  const help = useOpenHelpRequests();
  const totals = weekTotals(
    weeks.map((week) => week.data?.days ?? []),
    today,
  );
  const shownChild = family.length > 0 ? family[shownIndex % family.length] : undefined;
  const waiting = queue.data?.length ?? 0;
  const childNames = new Map(family.map((child) => [child.id, child.nickname]));

  return (
    <Page title={t('parents.titles.panel')}>
      <div className={sharedStyles.stack}>
        <div className={sharedStyles.actions}>
          <WeekNav
            weekOf={weekOf}
            weekEnd={addDays(weekOf, 6)}
            isCurrentWeek={weekOf === startOfWeek(today)}
            onChange={(days) => setWeekOf((current) => addDays(current, days))}
            onCurrent={() => setWeekOf(startOfWeek(today))}
          />
          <Link className={sharedStyles.link} href="/tarefas/nova">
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
                  <Surface tone="vanilla" padding={4}>
                    <div className={styles.hero}>
                      <span>
                        <strong>{t('parents.panel.waiting')}</strong>
                      </span>
                      <span className={styles.heroNumber}>{waiting}</span>
                      <Link className={sharedStyles.link} href="/confirmacoes">
                        {t('parents.panel.review')}
                        <span className={sharedStyles.srOnly}>
                          {' '}
                          {t('parents.panel.reviewLabel', { count: waiting })}
                        </span>
                      </Link>
                    </div>
                  </Surface>
                  {simple ? null : (
                    <>
                      <Stat
                        value={totals.done}
                        label={`${t('parents.panel.done')}: ${t('parents.panel.doneThisWeek')}`}
                        tone="mint"
                      />
                      <Stat
                        value={totals.pendingToday}
                        label={`${t('parents.panel.pendingLabel')}: ${t('parents.panel.pendingHint')}`}
                        tone="lavender"
                      />
                      <Stat
                        value={help.data?.length ?? 0}
                        label={t('parents.panel.askedHelp')}
                        tone="sky"
                      />
                    </>
                  )}
                </div>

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
