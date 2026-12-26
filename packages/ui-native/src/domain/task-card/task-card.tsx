import { Pressable, Text, View } from 'react-native';
import type { IconName } from '@app/icons';
import { Icon as InnerIcon } from '@app/icons/native';
import type { TaskCardProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { Button } from '../../actions/button/button';
import { StatusPill } from '../status-pill/status-pill';
import { createTaskCardStyles } from './task-card.styles';

export function TaskCard({
  title,
  iconName,
  status,
  statusLabel,
  metaLabel,
  highlighted = false,
  points,
  pointsLabel,
  actionLabel,
  onAction,
  onPress,
  testID,
}: TaskCardProps) {
  const theme = useUiTheme();
  const styles = createTaskCardStyles(theme);

  const content = (
    <>
      <View style={styles.iconWrap}>
        <InnerIcon name={iconName as IconName} size={32} color={theme.colors.text.default} />
      </View>
      <View style={styles.content}>
        <Text style={textStyle('subtitle', theme, 'extrabold')}>{title}</Text>
        {metaLabel ? (
          <Text style={[textStyle('caption', theme, 'semibold'), styles.meta]}>{metaLabel}</Text>
        ) : null}
        <View style={styles.badges}>
          <StatusPill status={status} label={statusLabel} />
          {points !== undefined && pointsLabel ? (
            <Text style={[textStyle('caption', theme, 'bold'), styles.points]}>{pointsLabel}</Text>
          ) : null}
        </View>
      </View>
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} />
      ) : null}
    </>
  );

  const cardStyle = [styles.card, highlighted && styles.highlighted];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [...cardStyle, pressed && styles.pressed]}
        testID={testID}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View style={cardStyle} testID={testID}>
      {content}
    </View>
  );
}
