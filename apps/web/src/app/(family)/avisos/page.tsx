import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { AlertsScreen } from '@/modules/alerts';

export const metadata: Metadata = { title: t('parents.titles.alerts') };

export default function AlertsPage() {
  return <AlertsScreen />;
}
