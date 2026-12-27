import { useEffect } from 'react';
import { Text, View } from 'react-native';
import type { IconName } from '@app/icons';
import { Icon as InnerIcon } from '@app/icons/native';
import type { ToastProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { Button } from '../../actions/button/button';
import { toneColor, toneIcons, toneSurface } from '../tone';
import { createToastStyles } from './toast.styles';

export function Toast({
  message,
  tone,
  iconName,
  actionLabel,
  onAction,
  onDismiss,
  durationMs,
  testID,
}: ToastProps) {
  const theme = useUiTheme();
  const styles = createToastStyles(theme);
  const color = toneColor(tone, theme);

  useEffect(() => {
    if (!durationMs || !onDismiss) {
      return;
    }
    const timeout = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timeout);
  }, [durationMs, onDismiss]);

  return (
    <View
      style={[styles.toast, { borderColor: color, backgroundColor: toneSurface(tone, theme) }]}
      accessibilityLiveRegion={tone === 'danger' ? 'assertive' : 'polite'}
      testID={testID}
    >
      <InnerIcon name={(iconName as IconName | undefined) ?? toneIcons[tone]} color={color} />
      <Text style={[textStyle('body', theme, 'bold'), styles.message]}>{message}</Text>
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="quiet" />
      ) : null}
    </View>
  );
}
