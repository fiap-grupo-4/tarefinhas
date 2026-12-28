'use client';

import { t } from '@app/i18n';
import { Button } from '@app/ui-web';
import { weekRangeLabel } from '../view-models/calendar';
import styles from '../dashboard.module.css';

export function WeekNav({
  weekOf,
  weekEnd,
  isCurrentWeek,
  onChange,
  onCurrent,
}: {
  weekOf: string;
  weekEnd: string;
  isCurrentWeek: boolean;
  onChange: (days: number) => void;
  onCurrent: () => void;
}) {
  return (
    <div role="group" aria-label={t('parents.panel.weekNav')} className={styles.weekNav}>
      <Button
        variant="quiet"
        iconName="arrow-left"
        accessibilityLabel={t('parents.panel.previousWeek')}
        onPress={() => onChange(-7)}
      />
      <span role="status" aria-live="polite" className={styles.weekLabel}>
        {weekRangeLabel(weekOf, weekEnd)}
      </span>
      <Button
        variant="quiet"
        iconName="arrow-right"
        accessibilityLabel={t('parents.panel.nextWeek')}
        onPress={() => onChange(7)}
      />
      {isCurrentWeek ? null : (
        <Button variant="quiet" label={t('parents.panel.thisWeek')} onPress={onCurrent} />
      )}
    </div>
  );
}
