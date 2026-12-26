import { StyleSheet, Text, View } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';
import type { StatProps } from '@app/ui-contracts';
import { surfaceToneColor } from '../../base/surface/surface.styles';
import { fontFamilyFor, textStyle } from '../../theme/text-style';
import { useUiTheme } from '../../theme/ui-theme-provider';

function createStyles(theme: ResolvedTheme, hero: boolean) {
  const base = theme.typography.fontSize.body;
  const valueSize = base * (hero ? 3 : 2);
  return StyleSheet.create({
    stat: {
      gap: theme.space[1],
      paddingHorizontal: hero ? theme.space[5] : theme.space[4],
      paddingVertical: hero ? theme.space[5] : theme.space[4],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.subtle,
      borderRadius: theme.shape.radius.card,
    },
    value: {
      color: theme.colors.text.default,
      fontFamily: fontFamilyFor('extrabold', theme),
      fontSize: valueSize,
      lineHeight: valueSize * 1.1,
      fontVariant: ['tabular-nums'],
    },
    label: { color: theme.colors.text.default },
  });
}

export function Stat({
  value,
  label,
  tone = 'card',
  hero = false,
  accessibilityLabel,
  testID,
}: StatProps) {
  const theme = useUiTheme();
  const styles = createStyles(theme, hero);
  return (
    <View
      style={[styles.stat, { backgroundColor: surfaceToneColor(tone, theme) }]}
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    >
      <Text style={styles.value} allowFontScaling>
        {value}
      </Text>
      <Text style={[textStyle(hero ? 'body' : 'caption', theme, 'semibold'), styles.label]}>
        {label}
      </Text>
    </View>
  );
}
