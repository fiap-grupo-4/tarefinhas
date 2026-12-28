'use client';

import { t } from '@app/i18n';
import { Checkbox } from '@app/ui-web';
import styles from './consent-field.module.css';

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
  return (
    <div className={styles.consent}>
      <Checkbox
        label={t('parents.auth.consent')}
        checked={checked}
        onCheckedChange={onCheckedChange}
        required
        requiredMark={t('common.form.required')}
        {...(error ? { error } : {})}
      />
      <details className={styles.term}>
        <summary>{t('parents.auth.termTitle')}</summary>
        <p>{t('parents.auth.termBody')}</p>
      </details>
    </div>
  );
}
