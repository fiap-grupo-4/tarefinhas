import { Pressable, Text, View } from 'react-native';
import { Icon as InnerIcon } from '@app/icons/native';
import type { StepListProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { createStepListStyles } from './step-list.styles';

export function StepList({
  steps,
  currentStepId,
  onToggleStep,
  accessibilityLabel,
  testID,
}: StepListProps) {
  const theme = useUiTheme();
  const styles = createStepListStyles(theme);

  return (
    <View style={styles.list} accessibilityLabel={accessibilityLabel} testID={testID}>
      {steps.map((step, index) => {
        const current = step.id === currentStepId;
        const row = (
          <>
            <View
              style={[
                styles.marker,
                current && styles.markerCurrent,
                step.done && styles.markerDone,
              ]}
            >
              {step.done ? (
                <InnerIcon name="check" size={18} color={theme.colors.feedback.success} />
              ) : (
                <Text
                  style={[
                    textStyle('caption', theme, 'extrabold'),
                    styles.markerText,
                    current && styles.markerTextCurrent,
                  ]}
                >
                  {index + 1}
                </Text>
              )}
            </View>
            <Text
              style={[
                textStyle('body', theme, current ? 'extrabold' : undefined),
                styles.label,
                step.done && styles.labelDone,
              ]}
            >
              {step.label}
            </Text>
          </>
        );
        const rowStyle = [styles.step, current && styles.current];

        if (onToggleStep) {
          return (
            <Pressable
              key={step.id}
              onPress={() => onToggleStep(step.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: step.done }}
              style={({ pressed }) => [...rowStyle, pressed && styles.pressed]}
            >
              {row}
            </Pressable>
          );
        }

        return (
          <View key={step.id} style={rowStyle}>
            {row}
          </View>
        );
      })}
    </View>
  );
}
