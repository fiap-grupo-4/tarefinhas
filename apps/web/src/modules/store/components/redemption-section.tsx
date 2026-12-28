'use client';

import type { RedemptionSummary } from '@app/application';
import { t } from '@app/i18n';
import { Banner, Dialog, EmptyState, Surface } from '@app/ui-web';
import { useEffect, useRef, useState } from 'react';
import { errorMessage, QueryState, sharedStyles, useSimpleMode, useToast } from '@/shared';
import { usePendingRedemptions, useResolveRedemption } from '../view-models/use-redemptions';
import { useRewards } from '../view-models/use-rewards';
import { DeliveryList } from './delivery-list';
import { FocusableSection } from './focusable-section';

export function RedemptionSection() {
  const redemptions = usePendingRedemptions();
  const rewards = useRewards();
  const iconOf = (rewardId: string) =>
    rewards.data?.items.find((reward) => reward.id === rewardId)?.icon ?? 'gift';
  const simple = useSimpleMode();
  const { show } = useToast();
  const heading = useRef<HTMLDivElement>(null);
  const [cancelling, setCancelling] = useState<RedemptionSummary>();
  const resolution = useResolveRedemption(({ action, redemption }, result) => {
    const names = { what: redemption.title, kid: redemption.childNickname };
    setCancelling(undefined);
    heading.current?.focus();
    show(
      action === 'deliver'
        ? t('parents.rewards.delivered', names)
        : t('parents.rewards.cancelled', {
            kid: redemption.childNickname,
            points: redemption.cost,
            balance: result.balance,
          }),
    );
  });

  const waiting = redemptions.data?.length ?? 0;
  // A refused request can be gone from the list, along with its buttons and their focus.
  const gone =
    resolution.failedId !== undefined &&
    redemptions.data?.every(({ id }) => id !== resolution.failedId) === true;
  const reason = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (gone) reason.current?.focus();
  }, [gone]);
  // Forgotten, not just hidden: the next command clears the refusal and it would open again.
  if (gone && cancelling) setCancelling(undefined);

  return (
    <FocusableSection title={t('parents.rewards.toDeliver')} headingRef={heading}>
      {simple || waiting === 0 ? null : (
        <p className={sharedStyles.muted}>
          {t('parents.rewards.waitingCount', { count: waiting })}
        </p>
      )}
      {resolution.failure && !cancelling ? (
        <div ref={reason} tabIndex={-1}>
          <Banner tone="danger" message={errorMessage(resolution.failure)} />
        </div>
      ) : null}
      <QueryState
        query={redemptions}
        isEmpty={(list) => list.length === 0}
        empty={
          <Surface padding={4} tone="mint">
            <EmptyState
              title={t('parents.rewards.emptyDeliveries')}
              description={t('parents.rewards.emptyDeliveriesHint')}
            />
          </Surface>
        }
      >
        {(list) => (
          <DeliveryList
            redemptions={simple ? list.slice(0, 1) : list}
            iconOf={iconOf}
            running={resolution.running}
            onDeliver={(redemption) => resolution.resolve({ action: 'deliver', redemption })}
            onCancel={
              simple
                ? undefined
                : (redemption) => {
                    resolution.reset();
                    setCancelling(redemption);
                  }
            }
          />
        )}
      </QueryState>
      <Dialog
        open={cancelling !== undefined}
        title={t('parents.rewards.cancelTitle', { kid: cancelling?.childNickname ?? '' })}
        description={t('parents.rewards.cancelDetail', {
          what: cancelling?.title ?? '',
          points: cancelling?.cost ?? 0,
          kid: cancelling?.childNickname ?? '',
        })}
        onClose={() => setCancelling(undefined)}
        closeLabel={t('common.actions.close')}
        primaryAction={{
          label: t('parents.rewards.cancelConfirm'),
          variant: 'primary',
          busy: resolution.running !== undefined,
          onPress: () =>
            cancelling && resolution.resolve({ action: 'cancel', redemption: cancelling }),
        }}
        secondaryAction={{
          label: t('parents.rewards.cancelKeep'),
          onPress: () => setCancelling(undefined),
        }}
      >
        {resolution.failure ? (
          <Banner tone="danger" message={errorMessage(resolution.failure)} />
        ) : null}
      </Dialog>
    </FocusableSection>
  );
}
