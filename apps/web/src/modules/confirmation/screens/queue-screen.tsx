'use client';

import { t } from '@app/i18n';
import Link from 'next/link';
import { ComingSoon, sharedStyles } from '@/shared';

export function QueueScreen() {
  return (
    <ComingSoon title={t('parents.titles.queue')}>
      <Link className={sharedStyles.link} href="/confirmacoes/historico">
        {t('parents.family.historyLink')}
      </Link>
    </ComingSoon>
  );
}
