import { Text as RNText } from 'react-native';
import type { TextProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { createTextStyles } from './text.styles';

export function Text({ children, variant = 'body', accessibilityLabel, testID }: TextProps) {
  const theme = useUiTheme();
  const styles = createTextStyles(theme);

  return (
    <RNText
      style={[
        styles.text,
        textStyle(variant, theme),
        variant === 'caption' ? styles.caption : undefined,
      ]}
      allowFontScaling
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    >
      {children}
    </RNText>
  );
}
