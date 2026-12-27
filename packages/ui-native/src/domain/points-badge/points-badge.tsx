import { Text, View } from 'react-native';
import { Icon as InnerIcon } from '@app/icons/native';
import type { PointsBadgeProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { createPointsBadgeStyles } from './points-badge.styles';

export function PointsBadge({ points, accessibilityLabel, testID }: PointsBadgeProps) {
  const theme = useUiTheme();
  const styles = createPointsBadgeStyles(theme);

  return (
    <View style={styles.badge} accessibilityLabel={accessibilityLabel} testID={testID}>
      <InnerIcon name="star" size={18} color={theme.colors.accent.points} />
      <Text
        style={[textStyle('caption', theme, 'bold'), styles.points]}
        accessibilityElementsHidden
      >
        {points}
      </Text>
    </View>
  );
}
