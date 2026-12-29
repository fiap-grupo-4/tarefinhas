'use client';

import type { RedemptionSummary } from '@app/application';
import { defaultFamilyTimezone } from '@app/domain';
import { t } from '@app/i18n';
import { Button, Icon, Surface } from '@app/ui-web';
import { sharedStyles } from '@/shared';
import { IconTile } from './icon-tile';
import styles from './store.module.css';

const requestedAt = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: defaultFamilyTimezone,
});

export function DeliveryList({
  redemptions,
  iconOf,
  running,
  onDeliver,
  onCancel,
}: {
  redemptions: RedemptionSummary[];
  iconOf: (rewardId: string) => string;
  /** The command on its way, if any: it is shown running and the other buttons wait. */
  running: { action: 'deliver' | 'cancel'; redemption: RedemptionSummary } | undefined;
  onDeliver: (redemption: RedemptionSummary) => void;
  /** Left out in simple mode, which keeps one action per screen. */
  onCancel?: ((redemption: RedemptionSummary) => void) | undefined;
}) {
  return (
    <ul className={sharedStyles.list}>
      {redemptions.map((redemption) => {
        const names = { what: redemption.title, kid: redemption.childNickname };
        const delivering = running?.action === 'deliver' && running.redemption.id === redemption.id;
        return (
          <li key={redemption.id}>
            <Surface padding={4}>
              <div className={styles.row}>
                <IconTile icon={iconOf(redemption.rewardId)} />
                <div className={styles.text}>
                  <strong>
                    {t('parents.rewards.swapTitle', {
                      kid: redemption.childNickname,
                      points: redemption.cost,
                      what: redemption.title,
                    })}
                  </strong>
                  <span className={sharedStyles.muted}>
                    {t('parents.rewards.requestedBy', {
                      name: redemption.childNickname,
                      when: requestedAt.format(new Date(redemption.requestedAt)),
                    })}
                  </span>
                </div>
                <span className={styles.waiting}>
                  <Icon name="clock" size={18} />
                  {t('parents.rewards.waitingDelivery')}
                </span>
                <div className={sharedStyles.actions}>
                  {onCancel ? (
                    <Button
                      variant="secondary"
                      label={t('parents.rewards.cancel')}
                      accessibilityLabel={t('parents.rewards.cancelNamed', names)}
                      blocked={running !== undefined}
                      onPress={() => onCancel(redemption)}
                    />
                  ) : null}
                  <Button
                    iconName="check"
                    label={t('parents.rewards.deliver')}
                    accessibilityLabel={t('parents.rewards.deliverNamed', names)}
                    loading={delivering}
                    blocked={running !== undefined && !delivering}
                    onPress={() => onDeliver(redemption)}
                  />
                </div>
              </div>
            </Surface>
          </li>
        );
      })}
    </ul>
  );
}
