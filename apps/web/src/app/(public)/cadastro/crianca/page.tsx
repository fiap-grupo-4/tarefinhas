import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { SignUpStepGate } from '@/modules/account';
import { FirstChildScreen } from '@/modules/children';

export const metadata: Metadata = { title: t('parents.titles.firstChild') };

export default function FirstChildPage() {
  return (
    <SignUpStepGate>
      <FirstChildScreen />
    </SignUpStepGate>
  );
}
