import { Modal, Pressable, Text, View } from 'react-native';
import type { DialogProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { Button } from '../../actions/button/button';
import { IconButton } from '../../actions/icon-button/icon-button';
import { createDialogStyles } from './dialog.styles';

export function Dialog({
  open,
  title,
  description,
  children,
  onClose,
  closeLabel,
  primaryAction,
  secondaryAction,
  testID,
}: DialogProps) {
  const theme = useUiTheme();
  const styles = createDialogStyles(theme);

  return (
    <Modal
      visible={open}
      transparent
      animationType={theme.motion.enabled ? 'fade' : 'none'}
      onRequestClose={onClose}
    >
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel={closeLabel}>
        <Pressable
          style={styles.dialog}
          onPress={() => {}}
          accessibilityViewIsModal
          testID={testID}
        >
          <View style={styles.header}>
            <Text
              style={[textStyle('subtitle', theme, 'extrabold'), styles.title]}
              accessibilityRole="header"
            >
              {title}
            </Text>
            <IconButton accessibilityLabel={closeLabel} iconName="x" onPress={onClose} />
          </View>
          {description ? (
            <Text style={[textStyle('body', theme), styles.description]}>{description}</Text>
          ) : null}
          {children ? <View style={styles.body}>{children}</View> : null}
          {primaryAction || secondaryAction ? (
            <View style={styles.actions}>
              {secondaryAction ? (
                <Button
                  label={secondaryAction.label}
                  onPress={secondaryAction.onPress}
                  variant="secondary"
                  disabled={secondaryAction.disabled ?? false}
                />
              ) : null}
              {primaryAction ? (
                <Button
                  label={primaryAction.label}
                  onPress={primaryAction.onPress}
                  variant={primaryAction.variant ?? 'primary'}
                  disabled={primaryAction.disabled ?? false}
                  loading={primaryAction.busy ?? false}
                />
              ) : null}
            </View>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
