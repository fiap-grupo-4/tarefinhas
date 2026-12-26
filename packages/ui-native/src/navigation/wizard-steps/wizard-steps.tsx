import { StyleSheet, Text, View } from 'react-native';
import { Icon as InnerIcon } from '@app/icons/native';
import type { ResolvedTheme } from '@app/tokens';
import type { WizardStepsProps } from '@app/ui-contracts';
import { textStyle } from '../../theme/text-style';
import { useUiTheme } from '../../theme/ui-theme-provider';

function createStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    steps: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: theme.space[2],
    },
    step: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space[2],
    },
    connector: {
      width: theme.space[5],
      height: 2,
      backgroundColor: theme.colors.border.default,
    },
    number: {
      alignItems: 'center',
      justifyContent: 'center',
      width: theme.space[6],
      height: theme.space[6],
      borderWidth: 2,
      borderColor: theme.colors.border.default,
      borderRadius: theme.shape.radius.pill,
      backgroundColor: theme.colors.surface.card,
    },
    numberDone: {
      borderColor: theme.colors.feedback.success,
      backgroundColor: theme.colors.feedback.successSurface,
    },
    numberCurrent: {
      borderColor: theme.colors.focus.outline,
      backgroundColor: theme.colors.focus.outline,
    },
    muted: { color: theme.colors.text.muted },
    strong: { color: theme.colors.text.default },
    onCurrent: { color: theme.colors.surface.card },
  });
}

export function WizardSteps({ steps, accessibilityLabel, testID }: WizardStepsProps) {
  const theme = useUiTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.steps} accessibilityLabel={accessibilityLabel} testID={testID}>
      {steps.map((step, index) => {
        const current = step.state === 'current';
        const done = step.state === 'done';
        return (
          <View
            key={step.id}
            style={styles.step}
            accessible
            accessibilityLabel={step.stateLabel ? `${step.label} (${step.stateLabel})` : step.label}
            accessibilityState={{ selected: current }}
          >
            {index > 0 ? <View style={styles.connector} /> : null}
            <View
              style={[
                styles.number,
                done && styles.numberDone,
                current && styles.numberCurrent,
              ]}
            >
              {done ? (
                <InnerIcon name="check" size={18} color={theme.colors.feedback.success} />
              ) : (
                <Text
                  style={[
                    textStyle('caption', theme, 'extrabold'),
                    current ? styles.onCurrent : styles.muted,
                  ]}
                >
                  {index + 1}
                </Text>
              )}
            </View>
            <Text
              style={[
                textStyle('body', theme, current ? 'extrabold' : 'semibold'),
                step.state === 'upcoming' ? styles.muted : styles.strong,
              ]}
            >
              {step.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
