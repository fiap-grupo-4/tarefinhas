'use client';

import { t } from '@app/i18n';
import { TaskFormScreen } from '../components/task-form-screen';

export function NewTaskScreen() {
  return <TaskFormScreen title={t('parents.titles.newTask')} backTo="/tarefas" pending={[]} />;
}
