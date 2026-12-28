import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { SignInScreen } from '@/modules/account';

export const metadata: Metadata = { title: t('parents.titles.signIn') };

export default function SignInPage() {
  return <SignInScreen />;
}
