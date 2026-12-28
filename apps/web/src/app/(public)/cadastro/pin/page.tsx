import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { PinScreen } from '@/modules/account';

export const metadata: Metadata = { title: t('parents.titles.pin') };

export default function PinPage() {
  return <PinScreen />;
}
