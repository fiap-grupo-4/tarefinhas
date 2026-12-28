import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { SignInScreen } from '@/modules/account';

export const metadata: Metadata = {
  title: t('parents.titles.signIn'),
  // The return path may carry an invite token.
  referrer: 'no-referrer',
};

export default function SignInPage() {
  return <SignInScreen />;
}
