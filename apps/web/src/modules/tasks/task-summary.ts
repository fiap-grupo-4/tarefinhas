import type { Recurrence, Task } from '@app/domain';
import { t, type MessageKey } from '@app/i18n';

const dayName = (day: number) => t(`parents.tasks.weekdayShort.${day}` as MessageKey);

function recurrenceText(recurrence: Recurrence): string {
  switch (recurrence.type) {
    case 'ONCE':
      return `${t('parents.tasks.once')}: ${recurrence.date}`;
    case 'DAILY':
      return t('parents.tasks.weekly');
    case 'WEEKDAYS':
      return recurrence.days.map(dayName).join(', ');
    case 'WEEKLY':
      return `${t('parents.tasks.everyWeek')}: ${t(`parents.tasks.weekdayLong.${recurrence.weekday}` as MessageKey)}`;
  }
}

/** The line under a task title: when it happens, how it repeats and what it is worth. */
export function summarizeTask(task: Task): string {
  const when = task.scheduledTime ?? t(`parents.tasks.periods.${task.period}` as MessageKey);
  return [
    recurrenceText(task.recurrence),
    when,
    t('parents.tasks.pointsCount', { count: task.points }),
  ].join(' · ');
}
