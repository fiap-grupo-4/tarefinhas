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
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  autoComplete: 'current-password' | 'new-password';
  error?: string | undefined;
  helperText?: string | undefined;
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
        {...(error ? { error } : {})}
        {...(helperText ? { helperText } : {})}
      />
      <div>
        <Button
          variant="quiet"
          label={visible ? t('parents.auth.hidePassword') : t('parents.auth.showPassword')}
          onPress={() => setVisible(!visible)}
        />
      </div>
    </div>
  );
}
