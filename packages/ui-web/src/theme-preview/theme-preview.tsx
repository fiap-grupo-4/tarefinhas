import { Icon } from '@app/icons/web';
import styles from './theme-preview.module.css';

export interface ThemePreviewProps {
  title?: string;
  description?: string;
}

const pastels = ['lavender', 'mint', 'peach', 'sky', 'vanilla', 'rose'] as const;

export function ThemePreview({
  title = 'Tarefinhas',
  description = 'A rotina da família, no ritmo de cada um.',
}: ThemePreviewProps) {
  return (
    <main className={styles.page}>
      <section className={styles.card} data-area="guardian" aria-labelledby="preview-guardian">
        <p className={styles.eyebrow} id="preview-guardian">
          Área dos pais
        </p>
        <h1>{title}</h1>
        <p className={styles.description}>{description}</p>
        <span className={styles.status}>
          <Icon name="check" color="var(--color-feedback-success)" accessibilityLabel="Concluído" />
          Tudo certo por aqui
        </span>
        <span className={styles.primary}>Aprovar todas</span>
      </section>
      <section className={styles.card} data-area="child" aria-label="Área da criança">
        <Icon
          name="sunrise"
          size={64}
          color="var(--color-text-default)"
          accessibilityLabel="Sol nascendo"
        />
        <p className={styles.eyebrow}>Manhã</p>
        <p className={styles.heading}>Arrumar a mochila</p>
        <span className={styles.swatches} aria-hidden="true">
          {pastels.map((tone) => (
            <span
              key={tone}
              className={styles.swatch}
              style={{ background: `var(--color-surface-pastel-${tone})` }}
            />
          ))}
        </span>
        <span className={styles.primary}>Começar</span>
      </section>
    </main>
  );
}
