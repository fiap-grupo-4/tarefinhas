import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { EditTaskScreen } from '@/modules/tasks';

export const metadata: Metadata = { title: t('parents.titles.editTask') };

export default function EditTaskPage() {
  return <EditTaskScreen />;
}
