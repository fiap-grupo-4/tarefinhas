import { View } from 'react-native';
import type { ToastViewportProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { createToastViewportStyles } from './toast-viewport.styles';

export function ToastViewport({ children, testID }: ToastViewportProps) {
  const theme = useUiTheme();
  const styles = createToastViewportStyles(theme);

  return (
    <View
      style={styles.viewport}
      pointerEvents="box-none"
      accessibilityLiveRegion="polite"
      testID={testID}
    >
      {children}
    </View>
  );
}
