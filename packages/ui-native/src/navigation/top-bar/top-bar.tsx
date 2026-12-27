import { Text, View } from 'react-native';
import type { TopBarProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { IconButton } from '../../actions/icon-button/icon-button';
import { createTopBarStyles } from './top-bar.styles';

export function TopBar({ title, onBack, backLabel, actions, testID }: TopBarProps) {
  const theme = useUiTheme();
  const styles = createTopBarStyles(theme);

  return (
    <View style={styles.topBar} accessibilityRole="header" testID={testID}>
      <View style={styles.start}>
        {onBack ? (
          <IconButton
            accessibilityLabel={backLabel ?? 'Back'}
            iconName="arrow-left"
            onPress={onBack}
          />
        ) : null}
        <Text style={[textStyle('title', theme, 'black'), styles.title]} numberOfLines={1}>
          {title}
        </Text>
      </View>
      {actions && actions.length > 0 ? (
        <View style={styles.actions}>
          {actions.map((action) => (
            <IconButton
              key={action.iconName + action.accessibilityLabel}
              accessibilityLabel={action.accessibilityLabel}
              iconName={action.iconName}
              onPress={action.onPress}
              variant={action.variant ?? 'secondary'}
              disabled={action.disabled ?? false}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}
