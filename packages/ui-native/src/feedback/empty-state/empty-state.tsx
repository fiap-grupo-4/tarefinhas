import { Text, View } from 'react-native';
import type { IconName } from '@app/icons';
import { Icon as InnerIcon } from '@app/icons/native';
import type { EmptyStateProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { Button } from '../../actions/button/button';
import { Mascot } from '../../domain/mascot/mascot';
import { createEmptyStateStyles } from './empty-state.styles';

export function EmptyState({
  title,
  description,
  iconName,
  mascotPose,
  actionLabel,
  onAction,
  testID,
}: EmptyStateProps) {
  const theme = useUiTheme();
  const styles = createEmptyStateStyles(theme);

  return (
    <View style={styles.empty} testID={testID}>
      {mascotPose ? <Mascot pose={mascotPose} size={96} /> : null}
      {!mascotPose && iconName ? (
        <InnerIcon name={iconName as IconName} size={64} color={theme.colors.text.muted} />
      ) : null}
      <Text style={[textStyle('subtitle', theme), styles.title]} accessibilityRole="header">
        {title}
      </Text>
      {description ? (
        <Text style={[textStyle('body', theme), styles.description]}>{description}</Text>
      ) : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} />
      ) : null}
    </View>
  );
}
