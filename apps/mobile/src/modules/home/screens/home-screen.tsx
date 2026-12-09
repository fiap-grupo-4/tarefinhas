import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { t } from '@app/i18n';
import { nativeFontFamilies } from '@/composition/fonts';
import { useTheme } from '@/composition/theme-provider';
import { ThemeControls } from '../components/theme-controls';

export function HomeScreen() {
  const { theme } = useTheme();
  const fonts = nativeFontFamilies[theme.fontFamily];
  const scale = theme.typography.levelScale;

  return (
    <ScrollView
      contentContainerStyle={[styles.page, { backgroundColor: theme.colors.surface.page }]}
    >
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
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
        <Text
          style={[
            styles.eyebrow,
            {
              color: theme.colors.text.muted,
              fontFamily: fonts.semibold,
              fontSize: theme.typography.size.caption * scale,
            },
          ]}
        >
          {t('home.eyebrow')}
        </Text>
        <Text
          style={{
            color: theme.colors.text.default,
            fontFamily: fonts.extrabold,
            fontSize: theme.typography.size.display * scale,
          }}
        >
          {t('home.title')}
        </Text>
        <Text
          style={{
            color: theme.colors.text.default,
            fontFamily: fonts.regular,
            fontSize: theme.typography.size.body * scale,
          }}
        >
          {t('common.app.tagline')}
        </Text>
        <ThemeControls />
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
  eyebrow: {
    letterSpacing: 0.2,
  },
});
