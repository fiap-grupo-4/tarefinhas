import { Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { timerSlicePath } from '@app/icons';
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
  const fraction = totalSeconds > 0 ? clamped / totalSeconds : 0;
  const size = theme.space[8] * 1.5;

  return (
    <View style={styles.wrapper} testID={testID}>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={label}
        accessibilityValue={{ min: 0, max: totalSeconds, now: clamped, text: valueText }}
      >
        <Svg width={size} height={size} viewBox="0 0 96 96">
          <Circle cx={48} cy={48} r={44} fill={theme.colors.surface.pastel.lavender} />
          {fraction > 0 ? (
            <Path d={timerSlicePath(fraction)} fill={theme.colors.focus.outline} />
          ) : null}
          <Circle
            cx={48}
            cy={48}
            r={44}
            fill="none"
            stroke={theme.colors.text.default}
            strokeWidth={2}
          />
        </Svg>
      </View>
      <Text style={[textStyle('subtitle', theme, 'extrabold'), styles.value]}>{valueText}</Text>
    </View>
  );
}
