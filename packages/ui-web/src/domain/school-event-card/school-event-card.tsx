import type { SchoolEventCardProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import styles from './school-event-card.module.scss';

export function SchoolEventCard({
  title,
  dateLabel,
  kindLabel,
  description,
  testID,
}: SchoolEventCardProps) {
  return (
    <article className={styles.card} data-testid={testID}>
      <span className={styles.icon}>
        <Icon name="school" size={32} />
      </span>
      <div className={styles.content}>
        <p className={styles.kind}>{kindLabel}</p>
        <h3 className={styles.title}>{title}</h3>
        {description ? <p className={styles.description}>{description}</p> : null}
        <p className={styles.date}>{dateLabel}</p>
      </div>
    </article>
  );
}
