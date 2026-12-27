import { Image, View, Text } from 'react-native';
import type { AvatarProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { createAvatarStyles } from './avatar.styles';

function initials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export function Avatar({ name, imageUrl, size = 40, testID }: AvatarProps) {
  const theme = useUiTheme();
  const styles = createAvatarStyles(theme);
  const containerSize = { width: size, height: size, borderRadius: size / 2 };

  return (
    <View
      style={[styles.container, containerSize]}
      accessibilityRole="image"
      accessibilityLabel={name}
      testID={testID}
    >
      {imageUrl ? (
        <Image source={{ uri: imageUrl }} style={[styles.image, containerSize]} />
      ) : (
        <Text style={[textStyle('label', theme, 'extrabold'), styles.label]}>{initials(name)}</Text>
      )}
    </View>
  );
}
