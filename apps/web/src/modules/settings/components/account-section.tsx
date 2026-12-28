'use client';

import { t } from '@app/i18n';
import { Button, Heading, Surface } from '@app/ui-web';
import { useState } from 'react';
import { sharedStyles } from '@/shared';
import { DeleteFamilyPrompt } from './delete-family-dialog';

export function AccountSection() {
  const [deleting, setDeleting] = useState(false);
  return (
    <Surface padding={5}>
      <div className={sharedStyles.stack}>
        <Heading level={2}>{t('parents.settings.accountTitle')}</Heading>
        <div>
          <Button
            variant="danger"
            label={t('parents.settings.deleteFamily')}
            onPress={() => setDeleting(true)}
          />
        </div>
      </div>
      {deleting ? <DeleteFamilyPrompt onClose={() => setDeleting(false)} /> : null}
    </Surface>
  );
}
