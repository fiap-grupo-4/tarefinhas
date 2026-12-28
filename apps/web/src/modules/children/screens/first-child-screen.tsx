'use client';

import { t } from '@app/i18n';
import { useRouter } from 'next/navigation';
import { sharedStyles, StandalonePage, useSimpleMode } from '@/shared';
import { ChildForm } from '../components/child-form';
import { useSaveChild } from '../view-models/use-children';

export function FirstChildScreen() {
  const router = useRouter();
  const simple = useSimpleMode();
  const save = useSaveChild((child) => router.push(`/cadastro/parear?crianca=${child.id}`));

  return (
    <StandalonePage title={t('parents.children.firstTitle')} width="medium">
      <p className={sharedStyles.muted}>
        {simple
          ? t('parents.auth.stepOf', { current: 3, total: 4 })
          : t('parents.children.noCredentials')}
      </p>
      <ChildForm
        pending={save.isPending || save.isSuccess}
        failure={save.error}
        onSubmit={(profile) => save.mutateAsync(profile)}
      />
    </StandalonePage>
  );
}
