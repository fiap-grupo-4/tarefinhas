'use client';

import { businessRules } from '@app/domain';
import { t } from '@app/i18n';
import { Button, TextField } from '@app/ui-web';
import { useState } from 'react';
import { Form } from '@/shared';
import { validateReturnDraft, type ReturnRefusal } from '../view-models/return';
import styles from '../confirmation.module.css';

function refusalText(refusal: ReturnRefusal): string {
  return refusal === 'required'
    ? t('parents.queue.returnRequired')
    : t('parents.queue.returnTooLong', { max: businessRules.returnMessage.maxLength });
}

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
  const [refusal, setRefusal] = useState<ReturnRefusal>();

  return (
    <Form
      onSubmit={() => {
        const draft = validateReturnDraft(message);
        setRefusal(draft.valid ? undefined : draft.reason);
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
          {...(refusal ? { error: refusalText(refusal) } : {})}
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
