'use client';

import { t } from '@app/i18n';
import { Page, useSimpleMode } from '@/shared';
import { CatalogSection } from '../components/catalog-section';
import { RedemptionSection } from '../components/redemption-section';

export function RewardsScreen() {
  const simple = useSimpleMode();
  return (
    <Page title={t('parents.rewards.title')}>
      <RedemptionSection />
      {simple ? null : <CatalogSection />}
    </Page>
  );
}
