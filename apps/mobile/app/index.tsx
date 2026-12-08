import { t } from '@app/i18n';
import { semantic, themes } from '@app/tokens';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

const theme = themes['light-standard'];

export default function HomeScreen() {
  return (
    <View style={styles.page}>
      <StatusBar style="dark" />
      <View style={styles.card}>
        <Text style={styles.eyebrow}>{t('home.eyebrow')}</Text>
        <Text style={styles.title}>{t('home.title')}</Text>
        <Text style={styles.body}>{t('common.app.tagline')}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: semantic.space[5],
    backgroundColor: theme.surface.page,
  },
  card: {
    width: '100%',
    maxWidth: 560,
    gap: semantic.space[3],
    padding: semantic.space[6],
    borderWidth: semantic.shape.borderWidth,
    borderColor: theme.border.default,
    borderRadius: semantic.shape.radius.card,
    backgroundColor: theme.surface.card,
  },
  eyebrow: {
    color: theme.text.muted,
    fontSize: semantic.typography.size.caption,
    fontWeight: semantic.typography.weight.semibold,
  },
  title: {
    color: theme.text.default,
    fontSize: semantic.typography.size.display,
    fontWeight: semantic.typography.weight.extrabold,
  },
  body: {
    color: theme.text.default,
    fontSize: semantic.typography.size.body,
  },
});
