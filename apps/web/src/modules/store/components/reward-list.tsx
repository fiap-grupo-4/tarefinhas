'use client';

import type { Reward } from '@app/domain';
import { t } from '@app/i18n';
import { Button, PointsBadge, Surface } from '@app/ui-web';
import { sharedStyles } from '@/shared';
import { IconTile } from './icon-tile';
import styles from './store.module.css';

export function RewardList({
  rewards,
  onEdit,
  onArchive,
}: {
  rewards: Reward[];
  onEdit: (reward: Reward) => void;
  onArchive: (reward: Reward) => void;
}) {
  return (
    <ul className={sharedStyles.list}>
      {rewards.map((reward) => (
        <li key={reward.id}>
          <Surface padding={4}>
            <div className={styles.row}>
              <IconTile icon={reward.icon} />
              <div className={styles.text}>
                <strong>{reward.title}</strong>
                <span className={sharedStyles.muted}>{t('parents.rewards.inAllStores')}</span>
              </div>
              <PointsBadge
                points={reward.cost}
                accessibilityLabel={t('parents.rewards.points', { points: reward.cost })}
              />
              <div className={sharedStyles.actions}>
                <Button
                  variant="secondary"
                  iconName="pencil"
                  label={t('parents.rewards.edit')}
                  accessibilityLabel={t('parents.rewards.editName', { name: reward.title })}
                  onPress={() => onEdit(reward)}
                />
                <Button
                  variant="secondary"
                  iconName="archive"
                  label={t('parents.rewards.archive')}
                  accessibilityLabel={t('parents.rewards.archiveName', { name: reward.title })}
                  onPress={() => onArchive(reward)}
                />
              </div>
            </div>
          </Surface>
        </li>
      ))}
    </ul>
  );
}
