import { Pressable, Text, View } from 'react-native';
import type { IconName } from '@app/icons';
import { Icon as InnerIcon } from '@app/icons/native';
import type { ChoiceCardProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { IconButton } from '../../actions/icon-button/icon-button';
import { createChoiceCardStyles } from './choice-card.styles';

export function ChoiceCard({
  title,
  iconName,
  selected,
  onPress,
  description,
  orderLabel,
  onMoveUp,
  onMoveDown,
  moveUpLabel,
  moveDownLabel,
  testID,
}: ChoiceCardProps) {
  const theme = useUiTheme();
  const styles = createChoiceCardStyles(theme);
  const iconColor = selected ? theme.colors.action.primary : theme.colors.text.default;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.card, selected && styles.selected, pressed && styles.pressed]}
      testID={testID}
    >
      <View style={styles.iconWrap}>
        <InnerIcon name={iconName as IconName} size={32} color={iconColor} />
      </View>
      <View style={styles.content}>
        <Text style={[textStyle('body', theme), styles.title]}>{title}</Text>
        {description ? (
          <Text style={[textStyle('label', theme), styles.description]}>{description}</Text>
        ) : null}
      </View>
      {orderLabel ? <Text style={[textStyle('label', theme), styles.order]}>{orderLabel}</Text> : null}
      {onMoveUp || onMoveDown ? (
        <View style={styles.movers}>
          {onMoveUp ? (
            <IconButton
              accessibilityLabel={moveUpLabel ?? 'Move up'}
              iconName="chevron-up"
              onPress={onMoveUp}
            />
          ) : null}
          {onMoveDown ? (
            <IconButton
              accessibilityLabel={moveDownLabel ?? 'Move down'}
              iconName="chevron-down"
              onPress={onMoveDown}
            />
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}
