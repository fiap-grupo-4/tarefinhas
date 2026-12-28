import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { AcceptInviteScreen } from '@/modules/family';

export const metadata: Metadata = {
  title: t('parents.titles.invite'),
  // The token in the address is a secret until the invite is accepted.
  referrer: 'no-referrer',
};

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <AcceptInviteScreen token={token} />;
}
