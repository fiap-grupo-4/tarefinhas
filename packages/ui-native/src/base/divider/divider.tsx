import { View } from 'react-native';
import type { DividerProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { createDividerStyles } from './divider.styles';

export function Divider({ orientation = 'horizontal', inset, testID }: DividerProps) {
  const theme = useUiTheme();
  const styles = createDividerStyles(theme);
  const isHorizontal = orientation === 'horizontal';
  const insetValue = inset ? theme.space[inset] : undefined;

  return (
    <View
      style={[
        styles.divider,
        {
          width: isHorizontal ? '100%' : theme.shape.borderWidth,
          height: isHorizontal ? theme.shape.borderWidth : '100%',
          marginHorizontal: isHorizontal && insetValue ? insetValue : undefined,
          marginVertical: !isHorizontal && insetValue ? insetValue : undefined,
        },
      ]}
      accessibilityRole="adjustment"
      testID={testID}
    />
  );
}
