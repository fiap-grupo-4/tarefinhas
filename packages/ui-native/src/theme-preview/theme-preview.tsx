import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@app/icons/native';
import type { ResolvedTheme } from '@app/tokens';
import { nativeFontFamilies } from '../theme/font-families';
import { useUiTheme } from '../theme/ui-theme-provider';

export interface ThemePreviewProps {
  theme?: ResolvedTheme;
  title?: string;
  description?: string;
}

export function ThemePreview({
  theme: themeProp,
  title = 'Tarefinhas',
  description = 'A rotina da família, no ritmo de cada um.',
}: ThemePreviewProps) {
  const theme = themeProp ?? useUiTheme();
  const fonts = nativeFontFamilies[theme.fontFamily];
  const scale = theme.typography.levelScale;

  return (
    <ScrollView
      contentContainerStyle={[styles.page, { backgroundColor: theme.colors.surface.page }]}
    >
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.colors.surface.card,
            borderColor: theme.colors.border.default,
            borderWidth: theme.shape.borderWidth,
            borderRadius: theme.shape.radius.card,
          },
        ]}
      >
        <Icon
          name="sunrise"
          size={64}
          color={theme.colors.action.primary}
          accessibilityLabel="Sol nascendo"
        />
        <Text
          style={{
            color: theme.colors.text.muted,
            fontFamily: fonts.semibold,
            fontSize: theme.typography.size.caption * scale,
          }}
        >
          Manhã
        </Text>
        <Text
          style={{
            color: theme.colors.text.default,
            fontFamily: fonts.extrabold,
            fontSize: theme.typography.size.display * scale,
          }}
        >
          {title}
        </Text>
        <Text
          style={{
            maxWidth: 520,
            color: theme.colors.text.default,
            fontFamily: fonts.regular,
            fontSize: theme.typography.size.body * scale,
            lineHeight:
              theme.typography.size.body * scale * theme.typography.lineHeight[theme.fontFamily],
          }}
        >
          {description}
        </Text>
        <View style={styles.status}>
          <Icon name="check" color={theme.colors.feedback.success} accessibilityLabel="Concluído" />
          <Text
            style={{
              color: theme.colors.feedback.success,
              fontFamily: fonts.semibold,
              fontSize: theme.typography.size.label * scale,
            }}
          >
            Tudo certo por aqui
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 560,
    gap: 12,
    padding: 32,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
