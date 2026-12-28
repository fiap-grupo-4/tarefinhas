'use client';

import { t } from '@app/i18n';
import { EmptyState, Heading, Surface, TopBar } from '@app/ui-web';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { Brand } from './brand';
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

const columns = { narrow: styles.narrow, medium: styles.medium, wide: styles.wide };

/** A screen without the shell: sign in, sign up, recovery and invite. */
export function StandalonePage({
  title,
  width = 'narrow',
  aside,
  children,
}: {
  title: string;
  width?: keyof typeof columns;
  /** Explanation beside the form; on a small screen it comes before it. */
  aside?: ReactNode;
  children: ReactNode;
}) {
  const heading = <Heading level={1}>{title}</Heading>;
  return (
    <div className={styles.standalone}>
      <a className={styles.skip} href="#conteudo">
        {t('common.a11yNav.skipToContent')}
      </a>
      <main id="conteudo" tabIndex={-1} className={columns[width]}>
        <Brand />
        <Surface padding={6}>
          {aside ? (
            <div className={styles.split}>
              <div className={styles.stack}>
                {heading}
                {aside}
              </div>
              <div className={styles.stack}>{children}</div>
            </div>
          ) : (
            <div className={styles.stack}>
              {heading}
              {children}
            </div>
          )}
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
