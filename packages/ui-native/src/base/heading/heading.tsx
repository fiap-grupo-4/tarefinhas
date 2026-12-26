import { Text as RNText } from 'react-native';
import type { HeadingProps, TextVariant } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { createHeadingStyles } from './heading.styles';

const levelConfig: Record<NonNullable<HeadingProps['level']>, { variant: TextVariant }> = {
  1: { variant: 'title' },
  2: { variant: 'subtitle' },
  3: { variant: 'subtitle' },
};

export function Heading({ children, level = 1, accessibilityLabel, testID }: HeadingProps) {
  const theme = useUiTheme();
  const styles = createHeadingStyles(theme);
  const config = levelConfig[level];

  return (
    <RNText
      style={[styles.heading, textStyle(config.variant, theme, level === 1 ? 'black' : undefined)]}
      accessibilityRole="header"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    >
      {children}
    </RNText>
  );
}
