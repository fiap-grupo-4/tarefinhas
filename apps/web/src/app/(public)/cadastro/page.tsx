import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { SignUpScreen } from '@/modules/account';

export const metadata: Metadata = { title: t('parents.titles.signUp') };

export default function SignUpPage() {
  return <SignUpScreen />;
}
