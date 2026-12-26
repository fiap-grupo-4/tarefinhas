import { View } from 'react-native';
import type { SurfaceProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { createSurfaceStyles, surfaceToneColor } from './surface.styles';

export function Surface({
  children,
  padding,
  elevated = false,
  tone = 'card',
  testID,
}: SurfaceProps) {
  const theme = useUiTheme();
  const styles = createSurfaceStyles(theme);
  const paddingValue = padding ? theme.space[padding] : undefined;

  return (
    <View
      style={[
        styles.surface,
        { backgroundColor: surfaceToneColor(tone, theme) },
        elevated ? styles.elevated : undefined,
        paddingValue ? { padding: paddingValue } : undefined,
      ]}
      testID={testID}
    >
      {children}
    </View>
  );
}
