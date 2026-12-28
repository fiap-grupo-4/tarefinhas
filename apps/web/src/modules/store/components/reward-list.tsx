'use client';

import type { Reward } from '@app/domain';
import { t } from '@app/i18n';
import { Button, Icon, Surface } from '@app/ui-web';
import { sharedStyles } from '@/shared';
import { rewardIcon } from '../catalog';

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
            <div className={sharedStyles.row}>
              <div className={sharedStyles.identity}>
                <Icon name={rewardIcon(reward.icon)} size={32} />
                <div>
                  <strong>{reward.title}</strong>
                  <p className={sharedStyles.muted}>
                    {t('parents.rewards.points', { points: reward.cost })}
                  </p>
                  <p className={sharedStyles.muted}>{t('parents.rewards.inAllStores')}</p>
                </div>
              </div>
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
