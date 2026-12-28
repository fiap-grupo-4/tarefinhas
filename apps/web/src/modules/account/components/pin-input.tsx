'use client';

import { t } from '@app/i18n';
import { TextField } from '@app/ui-web';

export function PinInput({
  label,
  value,
  onChangeText,
  error,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string | undefined;
}) {
  return (
    <TextField
      label={label}
      value={value}
      onChangeText={(typed) => onChangeText(typed.replace(/\D/g, '').slice(0, 4))}
      keyboardType="numeric"
      secureTextEntry
      autoComplete="off"
      required
      requiredMark={t('common.form.required')}
      {...(error ? { error } : {})}
    />
  );
}
