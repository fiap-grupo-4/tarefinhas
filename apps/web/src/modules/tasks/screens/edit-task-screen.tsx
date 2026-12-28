'use client';

import { t } from '@app/i18n';
import { parsePendencies, TaskFormScreen } from '../components/task-form-screen';

interface EditTaskScreenProps {
  taskId: string;
  /** Work a save left undone, as written in the URL (`pendencias=group,occurrences`). */
  pendencies?: string | undefined;
}

export function EditTaskScreen({ taskId, pendencies }: EditTaskScreenProps) {
  return (
    <TaskFormScreen
      title={t('parents.titles.editTask')}
      backTo="/tarefas"
      taskId={taskId}
      pending={parsePendencies(pendencies)}
    />
  );
}
