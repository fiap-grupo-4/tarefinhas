import { StyleSheet, Text, View } from 'react-native';
import { levelIllustrations } from '@app/icons';
import type { ResolvedTheme } from '@app/tokens';
import type { LevelBadgeProps } from '@app/ui-contracts';
import { textStyle } from '../../theme/text-style';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { IllustrationSvg } from '../illustration-svg';

function createStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    badge: {
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: theme.space[1],
      paddingHorizontal: theme.space[2],
      paddingVertical: theme.space[3],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.subtle,
      borderRadius: theme.shape.radius.card,
      backgroundColor: theme.colors.surface.card,
    },
    label: { textAlign: 'center' },
  });
}

export function LevelBadge({ level, label, testID }: LevelBadgeProps) {
  const theme = useUiTheme();
  const styles = createStyles(theme);
  return (
    <View style={styles.badge} testID={testID}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <IllustrationSvg art={levelIllustrations[level]} size={48} theme={theme} />
      </View>
      <Text style={[textStyle('body', theme, 'bold'), styles.label]}>{label}</Text>
    </View>
  );
}
