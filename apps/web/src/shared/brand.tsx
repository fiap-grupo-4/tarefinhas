import { t } from '@app/i18n';
import { Icon } from '@app/ui-web';
import styles from './brand.module.css';

/** The tile alone names nothing: it sits beside the name or inside a named navigation. */
export function BrandMark() {
  return (
    <span className={styles.mark} aria-hidden="true">
      <Icon name="sunrise" size={32} />
    </span>
  );
}

export function Brand() {
  return (
    <div className={styles.brand}>
      <BrandMark />
      <p className={styles.words}>
        <strong>{t('common.app.name')}</strong>
        <span>{t('common.app.tagline')}</span>
      </p>
    </div>
  );
}
