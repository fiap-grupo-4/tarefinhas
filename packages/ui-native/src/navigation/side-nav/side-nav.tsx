import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { IconName } from '@app/icons';
import { Icon as InnerIcon } from '@app/icons/native';
import type { ResolvedTheme } from '@app/tokens';
import type { SideNavProps } from '@app/ui-contracts';
import { textStyle } from '../../theme/text-style';
import { useUiTheme } from '../../theme/ui-theme-provider';

function createStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    nav: {
      gap: theme.space[2],
      paddingHorizontal: theme.space[3],
      paddingVertical: theme.space[5],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.subtle,
      borderRadius: theme.shape.radius.card,
      backgroundColor: theme.colors.surface.card,
    },
    group: {
      gap: theme.space[1],
    },
    groupLabel: {
      paddingHorizontal: theme.space[3],
      paddingTop: theme.space[3],
      color: theme.colors.text.muted,
    },
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space[2],
      minHeight: theme.space.touchMin,
      paddingHorizontal: theme.space[3],
      borderWidth: theme.shape.borderWidth,
      borderColor: 'transparent',
      borderRadius: theme.shape.radius.button,
    },
    active: {
      borderColor: theme.colors.border.subtle,
      backgroundColor: theme.colors.surface.muted,
    },
    activeBar: {
      position: 'absolute',
      left: 0,
      top: '20%',
      bottom: '20%',
      width: theme.space[1],
      borderRadius: theme.space[1],
      backgroundColor: theme.colors.action.primary,
    },
    label: {
      flex: 1,
      color: theme.colors.text.default,
    },
    count: {
      minWidth: theme.space[6],
      paddingHorizontal: theme.space[2],
      borderRadius: theme.shape.radius.pill,
      backgroundColor: theme.colors.action.primary,
    },
    countText: {
      color: theme.colors.action.onPrimary,
      textAlign: 'center',
    },
    pressed: {
      opacity: 0.85,
    },
  });
}

export function SideNav({ groups, activeKey, onChange, accessibilityLabel, testID }: SideNavProps) {
  const theme = useUiTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.nav} accessibilityLabel={accessibilityLabel} testID={testID}>
      {groups.map((group) => (
        <View key={group.key} style={styles.group}>
          {group.label ? (
            <Text style={[textStyle('caption', theme, 'bold'), styles.groupLabel]}>
              {group.label}
            </Text>
          ) : null}
          {group.items.map((item) => {
            const active = item.key === activeKey;
            const name =
              item.count !== undefined
                ? `${item.label}, ${item.count}${item.countLabel ? ` ${item.countLabel}` : ''}`
                : item.label;
            return (
              <Pressable
                key={item.key}
                onPress={() => onChange(item.key)}
                accessibilityRole="link"
                accessibilityLabel={name}
                accessibilityState={{ selected: active }}
                style={({ pressed }) => [
                  styles.item,
                  active && styles.active,
                  pressed && styles.pressed,
                ]}
              >
                {active ? <View style={styles.activeBar} /> : null}
                <InnerIcon name={item.iconName as IconName} color={theme.colors.text.default} />
                <Text
                  style={[
                    textStyle('body', theme, active ? 'extrabold' : 'semibold'),
                    styles.label,
                  ]}
                >
                  {item.label}
                </Text>
                {item.count !== undefined ? (
                  <View style={styles.count}>
                    <Text style={[textStyle('caption', theme, 'extrabold'), styles.countText]}>
                      {item.count}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
