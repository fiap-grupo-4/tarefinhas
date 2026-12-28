import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { RecoveryRequestScreen } from '@/modules/account';

export const metadata: Metadata = { title: t('parents.titles.recover') };

export default function RecoveryPage() {
  return <RecoveryRequestScreen />;
}
