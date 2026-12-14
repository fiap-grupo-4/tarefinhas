import type { IconName } from '@app/icons';
import type { RewardCardProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import { Button } from '../../actions/button/button';
import styles from './reward-card.module.scss';

export function RewardCard({
  title,
  costLabel,
  iconName,
  imageUrl,
  missingLabel,
  requestLabel,
  onRequest,
  disabled = false,
  testID,
}: RewardCardProps) {
  return (
    <div className={styles.card} data-testid={testID}>
      {imageUrl ? (
        <img className={styles.image} src={imageUrl} alt="" />
      ) : (
        <span className={styles.icon}>
          <Icon name={(iconName as IconName | undefined) ?? 'gift'} size={32} />
        </span>
      )}
      <div className={styles.content}>
        <p className={styles.title}>{title}</p>
        <p className={styles.cost}>{costLabel}</p>
        {missingLabel ? <p className={styles.missing}>{missingLabel}</p> : null}
      </div>
      <Button label={requestLabel} onPress={onRequest} disabled={disabled} />
    </div>
  );
}
