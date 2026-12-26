import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { Icon as InnerIcon } from '@app/icons/native';
import { useUiTheme } from '../theme/ui-theme-provider';
import { textStyle } from '../theme/text-style';
import { createFieldShellStyles } from './field-shell.styles';

interface FieldShellProps {
  label: string;
  error?: string | undefined;
  helperText?: string | undefined;
  required?: boolean;
  children: ReactNode;
}

export function FieldShell({
  label,
  error,
  helperText,
  required = false,
  children,
}: FieldShellProps) {
  const theme = useUiTheme();
  const styles = createFieldShellStyles(theme);

  return (
    <View style={styles.field}>
      <Text style={[textStyle('label', theme), styles.label]}>
        {label}
        {required ? <Text style={styles.required}> *</Text> : null}
      </Text>
      {children}
      {helperText ? (
        <Text style={[textStyle('caption', theme), styles.helper]}>{helperText}</Text>
      ) : null}
      {error ? (
        <View style={styles.errorRow}>
          <InnerIcon name="circle-alert" size={18} color={theme.colors.feedback.danger} />
          <Text
            style={[textStyle('caption', theme, 'semibold'), styles.error]}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            {error}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
