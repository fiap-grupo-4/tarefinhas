import { t } from '@app/i18n';
import styles from './home-screen.module.css';

export function HomeScreen() {
  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <p className={styles.eyebrow}>{t('home.eyebrow')}</p>
        <h1>{t('home.title')}</h1>
        <p>{t('common.app.tagline')}</p>
      </section>
    </main>
  );
}
