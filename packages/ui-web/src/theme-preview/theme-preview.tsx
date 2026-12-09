import { Icon } from '@app/icons/web';
import styles from './theme-preview.module.css';

export interface ThemePreviewProps {
  title?: string;
  description?: string;
}

export function ThemePreview({
  title = 'Tarefinhas',
  description = 'A rotina da família, no ritmo de cada um.',
}: ThemePreviewProps) {
  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <Icon
          name="sunrise"
          size={64}
          color="var(--color-action-primary)"
          accessibilityLabel="Sol nascendo"
        />
        <p className={styles.eyebrow}>Manhã</p>
        <h1>{title}</h1>
        <p className={styles.description}>{description}</p>
        <span className={styles.status}>
          <Icon name="check" color="var(--color-feedback-success)" accessibilityLabel="Concluído" />
          Tudo certo por aqui
        </span>
      </section>
    </main>
  );
}
