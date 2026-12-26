import { StyleSheet, Text, View } from 'react-native';
import { Icon as InnerIcon } from '@app/icons/native';
import type { ResolvedTheme } from '@app/tokens';
import type { ErrorStateProps } from '@app/ui-contracts';
import { Button } from '../../actions/button/button';
import { textStyle } from '../../theme/text-style';
import { useUiTheme } from '../../theme/ui-theme-provider';

function createStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    error: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.space[3],
      paddingHorizontal: theme.space[4],
      paddingVertical: theme.space[3],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.feedback.notice,
      borderRadius: theme.shape.radius.card,
      backgroundColor: theme.colors.feedback.noticeSurface,
    },
    content: {
      flex: 1,
      alignItems: 'flex-start',
      gap: theme.space[3],
    },
  });
}

export function ErrorState({ message, actionLabel, onAction, testID }: ErrorStateProps) {
  const theme = useUiTheme();
  const styles = createStyles(theme);
  return (
    <View
      style={styles.error}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      testID={testID}
    >
      <InnerIcon name="circle-alert" color={theme.colors.feedback.notice} />
      <View style={styles.content}>
        <Text style={textStyle('body', theme)}>{message}</Text>
        {actionLabel && onAction ? (
          <Button label={actionLabel} onPress={onAction} variant="secondary" />
        ) : null}
      </View>
    </View>
  );
}
