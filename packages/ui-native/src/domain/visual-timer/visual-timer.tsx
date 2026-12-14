import { Text, View } from 'react-native';
import type { VisualTimerProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { createVisualTimerStyles } from './visual-timer.styles';

export function VisualTimer({
  totalSeconds,
  remainingSeconds,
  label,
  valueText,
  testID,
}: VisualTimerProps) {
  const theme = useUiTheme();
  const styles = createVisualTimerStyles(theme);
  const clamped = Math.min(Math.max(remainingSeconds, 0), totalSeconds);
  const percent = totalSeconds > 0 ? (clamped / totalSeconds) * 100 : 0;

  return (
    <View style={styles.wrapper} testID={testID}>
      <View
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityLabel={label}
        accessibilityValue={{ min: 0, max: totalSeconds, now: clamped, text: valueText }}
      >
        <View style={[styles.fill, { width: `${percent}%` }]} />
      </View>
      <Text style={[textStyle('title', theme), styles.value]}>{valueText}</Text>
    </View>
  );
}
