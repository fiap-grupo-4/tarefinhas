import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { NewTaskScreen } from '@/modules/tasks';

export const metadata: Metadata = { title: t('parents.titles.newTask') };

export default function NewTaskPage() {
  return <NewTaskScreen />;
}
