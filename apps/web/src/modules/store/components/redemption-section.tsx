'use client';

import type { RedemptionSummary } from '@app/application';
import { t } from '@app/i18n';
import { Banner, Dialog, EmptyState } from '@app/ui-web';
import { useRef, useState } from 'react';
import { errorMessage, QueryState, sharedStyles, useSimpleMode, useToast } from '@/shared';
import { usePendingRedemptions, useResolveRedemption } from '../view-models/use-redemptions';
import { DeliveryList } from './delivery-list';
import { FocusableSection } from './focusable-section';

export function RedemptionSection() {
  const redemptions = usePendingRedemptions();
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

  return (
    <FocusableSection title={t('parents.rewards.toDeliver')} headingRef={heading}>
      {resolution.failure && !cancelling ? (
        <Banner tone="danger" message={errorMessage(resolution.failure)} />
      ) : null}
      <QueryState
        query={redemptions}
        isEmpty={(list) => list.length === 0}
        empty={
          <EmptyState
            title={t('parents.rewards.emptyDeliveries')}
            description={t('parents.rewards.emptyDeliveriesHint')}
          />
        }
      >
        {(list) => (
          <>
            {simple ? null : (
              <p className={sharedStyles.muted}>
                {t('parents.rewards.waitingCount', { count: list.length })}
              </p>
            )}
            <DeliveryList
              redemptions={simple ? list.slice(0, 1) : list}
              pending={resolution.pending}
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
          </>
        )}
      </QueryState>
      <Dialog
        open={cancelling !== undefined}
        title={t('parents.rewards.cancelTitle', { kid: cancelling?.childNickname ?? '' })}
        description={
          resolution.failure
            ? errorMessage(resolution.failure)
            : t('parents.rewards.cancelDetail', {
                what: cancelling?.title ?? '',
                points: cancelling?.cost ?? 0,
                kid: cancelling?.childNickname ?? '',
              })
        }
        onClose={() => setCancelling(undefined)}
        closeLabel={t('common.actions.close')}
        primaryAction={{
          label: t('parents.rewards.cancelConfirm'),
          variant: 'primary',
          disabled: resolution.pending,
          onPress: () =>
            cancelling && resolution.resolve({ action: 'cancel', redemption: cancelling }),
        }}
        secondaryAction={{
          label: t('parents.rewards.cancelKeep'),
          onPress: () => setCancelling(undefined),
        }}
      />
    </FocusableSection>
  );
}
