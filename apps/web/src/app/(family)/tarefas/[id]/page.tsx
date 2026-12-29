import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { EditTaskScreen } from '@/modules/tasks';

export const metadata: Metadata = { title: t('parents.titles.editTask') };

export default async function EditTaskPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pendencias?: string | string[] | undefined }>;
}) {
  const { id } = await params;
  const { pendencias } = await searchParams;
  return (
    <EditTaskScreen
      taskId={id}
      pendencies={Array.isArray(pendencias) ? pendencias[0] : pendencias}
    />
  );
}
