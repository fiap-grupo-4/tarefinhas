import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { PanelScreen } from '@/modules/dashboard';

export const metadata: Metadata = { title: t('parents.titles.panel') };

export default function PanelPage() {
  return <PanelScreen />;
}
