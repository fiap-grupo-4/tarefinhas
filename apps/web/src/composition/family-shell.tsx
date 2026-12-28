'use client';

import { t } from '@app/i18n';
import { Button, Dialog, SideNav, TabBar } from '@app/ui-web';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { sharedStyles, useFamilyRealtime, useSession, useSignOut } from '@/shared';
import styles from './family-shell.module.css';
import {
  activeDestination,
  navigationGroups,
  otherDestinations,
  tabDestinations,
} from './navigation';

const EXIT = 'exit';
const MORE = 'more';

export function FamilyShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const signOut = useSignOut();
  const session = useSession().data;
  const [moreOpen, setMoreOpen] = useState(false);
  useFamilyRealtime(session?.status === 'GUARDIAN' ? session.familyId : undefined);

  const exit = { key: EXIT, label: t('parents.nav.exit'), iconName: 'log-out' as const };
  const active = activeDestination(path);
  const activeTab = tabDestinations.some((item) => item.key === active) ? active : MORE;

  function open(key: string) {
    setMoreOpen(false);
    if (key === EXIT) signOut();
    else if (key === MORE) setMoreOpen(true);
    else router.push(key);
  }

  return (
    <div className={styles.shell}>
      <a className={sharedStyles.skip} href="#conteudo">
        {t('common.a11yNav.skipToContent')}
      </a>
      <div className={styles.side}>
        <SideNav
          groups={[...navigationGroups, { key: 'session', items: [exit] }]}
          activeKey={active}
          onChange={open}
          accessibilityLabel={t('parents.shell.menu')}
        />
      </div>
      <main id="conteudo" tabIndex={-1} className={styles.content}>
        {children}
      </main>
      <div className={styles.tabs}>
        <TabBar
          items={[
            ...tabDestinations,
            { key: MORE, label: t('parents.nav.more'), iconName: 'menu' },
          ]}
          activeKey={activeTab}
          onChange={open}
          accessibilityLabel={t('parents.shell.tabs')}
        />
      </div>
      <Dialog
        open={moreOpen}
        title={t('parents.shell.more')}
        onClose={() => setMoreOpen(false)}
        closeLabel={t('common.actions.close')}
      >
        <div className={sharedStyles.stack}>
          {[...otherDestinations, exit].map((item) => (
            <Button
              key={item.key}
              label={item.label}
              iconName={item.iconName}
              variant={item.key === active ? 'primary' : 'secondary'}
              onPress={() => open(item.key)}
            />
          ))}
        </div>
      </Dialog>
    </div>
  );
}
