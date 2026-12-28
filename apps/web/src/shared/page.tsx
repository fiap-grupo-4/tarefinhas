'use client';

import { t } from '@app/i18n';
import { EmptyState, Heading, Surface, TopBar } from '@app/ui-web';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import styles from './shared.module.css';

/** A screen inside the guardian shell, which already provides `<main>`. */
export function Page({
  title,
  backTo,
  children,
}: {
  title: string;
  backTo?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  return (
    <div className={styles.page}>
      <TopBar
        title={title}
        {...(backTo
          ? { onBack: () => router.push(backTo), backLabel: t('common.actions.back') }
          : {})}
      />
      {children}
    </div>
  );
}

/** A screen without the shell: sign in, sign up, recovery and invite. */
export function StandalonePage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={styles.standalone}>
      <a className={styles.skip} href="#conteudo">
        {t('common.a11yNav.skipToContent')}
      </a>
      <main id="conteudo" tabIndex={-1} className={styles.narrow}>
        <p className={styles.brand}>
          <strong>{t('common.app.name')}</strong>
          <span>{t('common.app.tagline')}</span>
        </p>
        <Surface padding={5}>
          <div className={styles.stack}>
            <Heading level={1}>{title}</Heading>
            {children}
          </div>
        </Surface>
      </main>
    </div>
  );
}

export function ComingSoon({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <Page title={title}>
      <EmptyState
        title={t('common.comingSoon.title')}
        description={t('common.comingSoon.description')}
      />
      {children}
    </Page>
  );
}
