import { Pressable, Text, View } from 'react-native';
import type { IconName } from '@app/icons';
import { Icon as InnerIcon } from '@app/icons/native';
import type { ListItemProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { Avatar } from '../../base/avatar/avatar';
import { createListItemStyles } from './list-item.styles';

export function ListItem({
  title,
  description,
  leadingIconName,
  avatarName,
  trailing = 'chevron',
  onPress,
  accessibilityLabel,
  testID,
}: ListItemProps) {
  const theme = useUiTheme();
  const styles = createListItemStyles(theme);

  const content = (
    <>
      {avatarName ? <Avatar name={avatarName} /> : null}
      {!avatarName && leadingIconName ? (
        <InnerIcon name={leadingIconName as IconName} color={theme.colors.text.muted} />
      ) : null}
      <View style={styles.text}>
        <Text style={[textStyle('body', theme, 'semibold'), styles.title]}>{title}</Text>
        {description ? (
          <Text style={[textStyle('caption', theme), styles.description]}>{description}</Text>
        ) : null}
      </View>
      {trailing === 'chevron' ? (
        <InnerIcon name="chevron-right" color={theme.colors.text.muted} />
      ) : null}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? title}
        style={({ pressed }) => [styles.item, pressed && styles.pressed]}
        testID={testID}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View style={styles.item} accessibilityLabel={accessibilityLabel} testID={testID}>
      {content}
    </View>
  );
}
