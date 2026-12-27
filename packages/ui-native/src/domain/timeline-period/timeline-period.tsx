import { Text, View } from 'react-native';
import { Icon as InnerIcon } from '@app/icons/native';
import type { TimelinePeriodProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { periodIcons, periodColor } from '../visuals';
import { createTimelinePeriodStyles } from './timeline-period.styles';

export function TimelinePeriod({
  period,
  label,
  summaryLabel,
  children,
  testID,
}: TimelinePeriodProps) {
  const theme = useUiTheme();
  const styles = createTimelinePeriodStyles(theme);
  const background = periodColor(period, theme);

  return (
    <View style={styles.container} testID={testID}>
      <View style={[styles.header, { backgroundColor: background }]}>
        <InnerIcon name={periodIcons[period]} color={theme.colors.text.default} />
        <Text
          style={[textStyle('subtitle', theme, 'black'), styles.label]}
          accessibilityRole="header"
        >
          {label}
        </Text>
        {summaryLabel ? (
          <Text style={[textStyle('caption', theme, 'bold'), styles.summary]}>{summaryLabel}</Text>
        ) : null}
      </View>
      {children ? <View style={styles.body}>{children}</View> : null}
    </View>
  );
}
