'use client';

import { t } from '@app/i18n';
import { Icon, Surface } from '@app/ui-web';
import { sharedStyles } from '@/shared';
import { newPasswordError } from '../validation';

export function PasswordRules({ password }: { password: string }) {
  const done = !newPasswordError(password);
  return (
    <Surface tone={done ? 'mint' : 'page'} padding={3}>
      <div className={sharedStyles.stack}>
        <strong>{t('parents.auth.strongPassword')}</strong>
        <span className={sharedStyles.identity}>
          <Icon name={done ? 'circle-check' : 'info'} />
          <span>
            {t('parents.auth.ruleLength')}
            <span className={sharedStyles.srOnly}>
              : {done ? t('parents.auth.ruleDone') : t('parents.auth.ruleMissing')}
            </span>
          </span>
        </span>
      </div>
    </Surface>
  );
}
