import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { SignUpStepGate } from '@/modules/account';
import { SignUpPairingScreen } from '@/modules/children';

export const metadata: Metadata = { title: t('parents.titles.pairing') };

export default function SignUpPairingPage() {
  return (
    <SignUpStepGate>
      <SignUpPairingScreen />
    </SignUpStepGate>
  );
}
