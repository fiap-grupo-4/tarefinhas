import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { PairingScreen } from '@/modules/children';

export const metadata: Metadata = { title: t('parents.titles.pairing') };

export default function PairingPage() {
  return <PairingScreen />;
}
