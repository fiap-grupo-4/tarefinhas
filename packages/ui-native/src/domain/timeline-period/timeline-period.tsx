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
  const color = periodColor(period, theme);

  return (
    <View testID={testID}>
      <View style={[styles.header, { borderBottomColor: color }]}>
        <InnerIcon name={periodIcons[period]} color={color} />
        <Text style={[textStyle('subtitle', theme), styles.label]} accessibilityRole="header">
          {label}
        </Text>
        {summaryLabel ? (
          <Text style={[textStyle('label', theme), styles.summary]}>{summaryLabel}</Text>
        ) : null}
      </View>
      {children ? <View style={styles.body}>{children}</View> : null}
    </View>
  );
}
