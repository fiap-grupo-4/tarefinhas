import { Pressable, StyleSheet } from 'react-native';
import { Icon as InnerIcon } from '@app/icons/native';
import type { ResolvedTheme } from '@app/tokens';
import type { ListenButtonProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';

function createStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    base: {
      alignItems: 'center',
      justifyContent: 'center',
      width: theme.space.touchMin,
      height: theme.space.touchMin,
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.focus.outline,
      borderRadius: theme.shape.radius.pill,
      backgroundColor: theme.colors.surface.pastel.lavender,
    },
    pressed: { opacity: 0.85 },
    disabled: { opacity: 0.55, borderStyle: 'dashed' },
  });
}

export function ListenButton({
  accessibilityLabel,
  accessibilityHint,
  onPress,
  disabled = false,
  testID,
}: ListenButtonProps) {
  const theme = useUiTheme();
  const styles = createStyles(theme);

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.base,
        pressed && !disabled ? styles.pressed : undefined,
        disabled ? styles.disabled : undefined,
      ]}
      testID={testID}
    >
      <InnerIcon name="volume-2" color={theme.colors.text.default} />
    </Pressable>
  );
}
