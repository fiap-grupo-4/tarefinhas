import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { ApprovalHistoryScreen } from '@/modules/family';

export const metadata: Metadata = { title: t('parents.titles.history') };

export default function HistoryPage() {
  return <ApprovalHistoryScreen />;
}
