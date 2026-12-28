'use client';

import { t } from '@app/i18n';
import { Surface } from '@app/ui-web';
import Link from 'next/link';
import { Page, sharedStyles, StandalonePage, useSimpleMode } from '@/shared';
import { PairingPanel } from '../components/pairing-panel';

export function PairingScreen() {
  return (
    <Page title={t('parents.pairing.title')} backTo="/criancas">
      <Surface padding={5}>
        <PairingPanel />
      </Surface>
    </Page>
  );
}

/** Last step of the sign up, which may be left for later. */
export function SignUpPairingScreen() {
  const simple = useSimpleMode();
  return (
    <StandalonePage title={t('parents.pairing.title')} width="medium">
      {simple ? (
        <p className={sharedStyles.muted}>{t('parents.auth.stepOf', { current: 4, total: 4 })}</p>
      ) : null}
      <PairingPanel />
      <Link className={sharedStyles.link} href="/painel">
        {t('parents.pairing.finish')}
      </Link>
    </StandalonePage>
  );
}
