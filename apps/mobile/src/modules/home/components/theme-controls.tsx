import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { t } from '@app/i18n';
import type { FontFamily, FontLevel } from '@app/tokens';
import { nativeFontFamilies } from '@/composition/fonts';
import { useTheme } from '@/composition/theme-provider';

export function ThemeControls() {
  const { preferences, theme, updatePreferences } = useTheme();
  const fonts = nativeFontFamilies[theme.fontFamily];

  const choice = (label: string, selected: boolean, onPress: () => void) => (
    <Pressable
      key={label}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.choice,
        {
          minHeight: theme.space.touchMin,
          borderColor: theme.colors.border.default,
          borderWidth: theme.shape.borderWidth,
          backgroundColor: selected ? theme.colors.action.primary : theme.colors.surface.card,
        },
      ]}
    >
      <Text
        style={{
          color: selected ? theme.colors.action.onPrimary : theme.colors.text.default,
          fontFamily: fonts.semibold,
          fontSize: theme.typography.size.caption * theme.typography.levelScale,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );

  return (
    <View style={styles.controls}>
      <Text
        style={{
          color: theme.colors.text.default,
          fontFamily: fonts.bold,
          fontSize: theme.typography.size.subtitle * theme.typography.levelScale,
        }}
      >
        {t('a11y.theme.label')}
      </Text>
      <Text style={{ color: theme.colors.text.default, fontFamily: fonts.regular }}>
        {t('a11y.theme.colorScheme')}
      </Text>
      <View style={styles.choices}>
        {choice(t('a11y.theme.light'), theme.mode === 'light', () =>
          updatePreferences({ theme: 'light' }),
        )}
        {choice(t('a11y.theme.dark'), theme.mode === 'dark', () =>
          updatePreferences({ theme: 'dark' }),
        )}
      </View>
      <Text style={{ color: theme.colors.text.default, fontFamily: fonts.regular }}>
        {t('a11y.theme.fontFamily')}
      </Text>
      <View style={styles.choices}>
        {(['default', 'readable', 'dyslexia'] as FontFamily[]).map((family) =>
          choice(
            t(
              family === 'default'
                ? 'a11y.theme.fontDefault'
                : family === 'readable'
                  ? 'a11y.theme.fontReadable'
                  : 'a11y.theme.fontDyslexia',
            ),
            theme.fontFamily === family,
            () => updatePreferences({ fontFamily: family }),
          ),
        )}
      </View>
      <Text style={{ color: theme.colors.text.default, fontFamily: fonts.regular }}>
        {t('a11y.theme.fontLevel')}
      </Text>
      <View style={styles.choices}>
        {([1, 2, 3, 4] as FontLevel[]).map((level) =>
          choice(`${[100, 115, 130, 150][level - 1]}%`, theme.fontLevel === level, () =>
            updatePreferences({ fontLevel: level }),
          ),
        )}
      </View>
      <View style={styles.switchRow}>
        <Switch
          accessibilityLabel={t('a11y.theme.high')}
          accessibilityHint={t('a11y.theme.toggleHint')}
          value={theme.contrast === 'high'}
          onValueChange={(enabled) =>
            updatePreferences({ contrast: enabled ? 'high' : 'standard' })
          }
        />
        <Text style={{ color: theme.colors.text.default, fontFamily: fonts.regular }}>
          {t('a11y.theme.high')}
        </Text>
      </View>
      <View style={styles.switchRow}>
        <Switch
          accessibilityLabel={t('a11y.theme.reducedMotion')}
          accessibilityHint={t('a11y.theme.toggleHint')}
          value={preferences.reducedMotion ?? false}
          onValueChange={(reducedMotion) => updatePreferences({ reducedMotion })}
        />
        <Text style={{ color: theme.colors.text.default, fontFamily: fonts.regular }}>
          {t('a11y.theme.reducedMotion')}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  controls: {
    gap: 16,
    marginTop: 16,
    paddingTop: 24,
  },
  choices: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choice: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  switchRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});
