import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { TasksScreen } from '@/modules/tasks';

export const metadata: Metadata = { title: t('parents.titles.tasks') };

export default function TasksPage() {
  return <TasksScreen />;
}
