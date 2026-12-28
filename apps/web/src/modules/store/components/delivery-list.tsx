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
  pending,
  onDeliver,
  onCancel,
}: {
  redemptions: RedemptionSummary[];
  iconOf: (rewardId: string) => string;
  pending: boolean;
  onDeliver: (redemption: RedemptionSummary) => void;
  /** Left out in simple mode, which keeps one action per screen. */
  onCancel?: ((redemption: RedemptionSummary) => void) | undefined;
}) {
  return (
    <ul className={sharedStyles.list}>
      {redemptions.map((redemption) => {
        const names = { what: redemption.title, kid: redemption.childNickname };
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
                      disabled={pending}
                      onPress={() => onCancel(redemption)}
                    />
                  ) : null}
                  <Button
                    iconName="check"
                    label={t('parents.rewards.deliver')}
                    accessibilityLabel={t('parents.rewards.deliverNamed', names)}
                    disabled={pending}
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
