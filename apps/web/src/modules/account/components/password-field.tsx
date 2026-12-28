'use client';

import { t } from '@app/i18n';
import { Button, TextField } from '@app/ui-web';
import { useState } from 'react';
import { sharedStyles } from '@/shared';

export function PasswordField({
  label,
  value,
  onChangeText,
  autoComplete,
  error,
  helperText,
  hint,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  autoComplete: 'current-password' | 'new-password';
  error?: string | undefined;
  helperText?: string | undefined;
  /** Read with the field, for when the same rule is also drawn beside it. */
  hint?: string | undefined;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className={sharedStyles.stack}>
      <TextField
        label={label}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={!visible}
        autoComplete={autoComplete}
        required
        requiredMark={t('common.form.required')}
        {...(error ? { error } : {})}
        {...(helperText ? { helperText } : {})}
        {...(hint ? { accessibilityHint: hint } : {})}
      />
      <div>
        <Button
          variant="quiet"
          iconName={visible ? 'eye-off' : 'eye'}
          label={visible ? t('parents.auth.hidePassword') : t('parents.auth.showPassword')}
          onPress={() => setVisible(!visible)}
        />
      </div>
    </div>
  );
}
