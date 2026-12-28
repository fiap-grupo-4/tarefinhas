import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { NewPasswordScreen } from '@/modules/account';

export const metadata: Metadata = { title: t('parents.titles.newPassword') };

export default function NewPasswordPage() {
  return <NewPasswordScreen />;
}
