import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { RewardsScreen } from '@/modules/store';

export const metadata: Metadata = { title: t('parents.titles.rewards') };

export default function RewardsPage() {
  return <RewardsScreen />;
}
