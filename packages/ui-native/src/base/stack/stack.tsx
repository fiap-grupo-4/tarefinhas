import { View } from 'react-native';
import type { StackProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { createStackStyles } from './stack.styles';

type FlexAlign = 'flex-start' | 'center' | 'flex-end' | 'stretch';
type FlexJustify = 'flex-start' | 'center' | 'flex-end' | 'space-between';

const alignMap: Record<NonNullable<StackProps['align']>, FlexAlign> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  stretch: 'stretch',
};

const justifyMap: Record<NonNullable<StackProps['justify']>, FlexJustify> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  between: 'space-between',
};

export function Stack({
  children,
  direction = 'vertical',
  gap,
  align = 'stretch',
  justify = 'start',
  testID,
}: StackProps) {
  const theme = useUiTheme();
  const styles = createStackStyles(theme);

  return (
    <View
      style={[
        styles.stack,
        {
          flexDirection: direction === 'vertical' ? 'column' : 'row',
          gap: gap ? theme.space[gap] : undefined,
          alignItems: alignMap[align],
          justifyContent: justifyMap[justify],
        },
      ]}
      testID={testID}
    >
      {children}
    </View>
  );
}
