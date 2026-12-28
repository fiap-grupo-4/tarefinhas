import { Pressable, Text, View } from 'react-native';
import type { IconName } from '@app/icons';
import { Icon as InnerIcon } from '@app/icons/native';
import type { TabBarProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { createTabBarStyles } from './tab-bar.styles';

export function TabBar({ items, activeKey, onChange, accessibilityLabel, testID }: TabBarProps) {
  const theme = useUiTheme();
  const styles = createTabBarStyles(theme);

  return (
    <View style={styles.tabBar} accessibilityLabel={accessibilityLabel} testID={testID}>
      {items.map((item) => {
        const active = item.key === activeKey;
        const color = theme.colors.text.default;
        return (
          <Pressable
            key={item.key}
            onPress={() => onChange(item.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={
              item.badgeDescription
                ? `${item.label}, ${item.badgeLabel} ${item.badgeDescription}`
                : item.label
            }
            style={({ pressed }) => [
              styles.item,
              active && styles.active,
              pressed && styles.pressed,
            ]}
          >
            <View>
              <InnerIcon name={item.iconName as IconName} color={color} />
              {item.badgeLabel ? (
                <View style={styles.badge}>
                  <Text style={[textStyle('caption', theme, 'extrabold'), styles.badgeText]}>
                    {item.badgeLabel}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text
              style={[textStyle('caption', theme, active ? 'extrabold' : 'semibold'), { color }]}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
