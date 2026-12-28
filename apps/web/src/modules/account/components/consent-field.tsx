'use client';

import { t } from '@app/i18n';
import { Button, Checkbox, Dialog } from '@app/ui-web';
import { useState } from 'react';

/** The consent is required to go on; the database keeps no record of it. */
export function ConsentField({
  checked,
  onCheckedChange,
  error,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  error?: string | undefined;
}) {
  const [termOpen, setTermOpen] = useState(false);
  return (
    <div>
      <Checkbox
        label={t('parents.auth.consent')}
        checked={checked}
        onCheckedChange={onCheckedChange}
        required
        {...(error ? { error } : {})}
      />
      <Button
        variant="quiet"
        label={t('parents.auth.readTerm')}
        onPress={() => setTermOpen(true)}
      />
      <Dialog
        open={termOpen}
        title={t('parents.auth.termTitle')}
        description={t('parents.auth.termBody')}
        onClose={() => setTermOpen(false)}
        closeLabel={t('common.actions.close')}
      />
    </div>
  );
}
