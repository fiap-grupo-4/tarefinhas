import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { QueueScreen } from '@/modules/confirmation';

export const metadata: Metadata = { title: t('parents.titles.queue') };

export default function QueuePage() {
  return <QueueScreen />;
}
