import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { DayScreen } from '@/modules/dashboard';

export const metadata: Metadata = { title: t('parents.titles.day') };

export default function DayPage() {
  return <DayScreen />;
}
