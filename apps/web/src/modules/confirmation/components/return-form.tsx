'use client';

import { t } from '@app/i18n';
import { Button, TextField } from '@app/ui-web';
import { useState } from 'react';
import { Form } from '@/shared';
import { validateReturnDraft } from '../view-models/return';
import styles from '../confirmation.module.css';

export function ReturnForm({
  pending,
  onSubmit,
  onCancel,
}: {
  pending: boolean;
  onSubmit: (message: string) => unknown;
  onCancel: () => void;
}) {
  const [message, setMessage] = useState('');
  const [invalid, setInvalid] = useState(false);

  return (
    <Form
      onSubmit={() => {
        const draft = validateReturnDraft(message);
        setInvalid(!draft.valid);
        if (draft.valid && !pending) return onSubmit(draft.message);
      }}
    >
      <div className={styles.returnForm}>
        <TextField
          label={t('parents.queue.returnLabel')}
          value={message}
          onChangeText={setMessage}
          placeholder={t('parents.queue.returnPlaceholder')}
          helperText={t('parents.queue.returnHint')}
          {...(invalid ? { error: t('parents.queue.returnRequired') } : {})}
        />
        <div className={styles.actions}>
          <Button
            submit
            label={t('parents.queue.returnSend')}
            loading={pending}
            disabled={pending}
          />
          <Button variant="quiet" label={t('common.actions.cancel')} onPress={onCancel} />
        </div>
      </div>
    </Form>
  );
}
