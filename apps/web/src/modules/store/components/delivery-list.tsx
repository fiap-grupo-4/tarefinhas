'use client';

import type { RedemptionSummary } from '@app/application';
import { t } from '@app/i18n';
import { Button, Icon, Surface } from '@app/ui-web';
import { sharedStyles } from '@/shared';

const requestedAt = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});

export function DeliveryList({
  redemptions,
  pending,
  onDeliver,
  onCancel,
}: {
  redemptions: RedemptionSummary[];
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
              <div className={sharedStyles.row}>
                <div className={sharedStyles.identity}>
                  <Icon name="gift" size={32} />
                  <div>
                    <strong>{redemption.title}</strong>
                    <p className={sharedStyles.muted}>
                      {t('parents.rewards.requestedBy', {
                        name: redemption.childNickname,
                        when: requestedAt.format(new Date(redemption.requestedAt)),
                      })}
                    </p>
                    <p className={sharedStyles.muted}>
                      {t('parents.rewards.points', { points: redemption.cost })} ·{' '}
                      {t('parents.rewards.waitingDelivery')}
                    </p>
                  </div>
                </div>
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
