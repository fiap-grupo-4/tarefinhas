import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { SettingsScreen } from '@/modules/settings';

export const metadata: Metadata = { title: t('parents.titles.settings') };

export default function SettingsPage() {
  return <SettingsScreen />;
}
