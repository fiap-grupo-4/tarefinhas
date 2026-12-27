import { Text, View } from 'react-native';
import type { ProgressBarProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { createProgressBarStyles } from './progress-bar.styles';

export function ProgressBar({ value, max, label, valueText, testID }: ProgressBarProps) {
  const theme = useUiTheme();
  const styles = createProgressBarStyles(theme);
  const clamped = Math.min(Math.max(value, 0), max);
  const percent = max > 0 ? (clamped / max) * 100 : 0;

  return (
    <View style={styles.wrapper} testID={testID}>
      <View
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityLabel={label}
        accessibilityValue={{ min: 0, max, now: clamped, text: valueText }}
      >
        <View style={[styles.fill, { width: `${percent}%` }]} />
      </View>
      {valueText ? (
        <Text style={[textStyle('caption', theme, 'bold'), styles.valueText]}>{valueText}</Text>
      ) : null}
    </View>
  );
}
