import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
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

export function FieldShell({ label, error, helperText, required = false, children }: FieldShellProps) {
  const theme = useUiTheme();
  const styles = createFieldShellStyles(theme);

  return (
    <View style={styles.field}>
      <Text style={[styles.label, textStyle('label', theme)]}>
        {label}
        {required ? <Text style={styles.required}> *</Text> : null}
      </Text>
      {children}
      {helperText ? (
        <Text style={[styles.helper, textStyle('caption', theme)]}>{helperText}</Text>
      ) : null}
      {error ? (
        <Text
          style={[styles.error, textStyle('caption', theme)]}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}
