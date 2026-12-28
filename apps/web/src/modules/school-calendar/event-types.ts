import type { SchoolEventType } from '@app/domain';
import { t } from '@app/i18n';

export const eventTypeLabels: Record<SchoolEventType, string> = {
  EXAM: t('parents.agenda.exam'),
  ASSIGNMENT: t('parents.agenda.delivery'),
  EVENT: t('parents.agenda.event'),
};
