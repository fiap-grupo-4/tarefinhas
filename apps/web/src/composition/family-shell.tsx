'use client';

import { t } from '@app/i18n';
import { Button, Dialog, SideNav, TabBar } from '@app/ui-web';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import {
  BrandMark,
  sharedStyles,
  useFamilyRealtime,
  useLeaveGuard,
  useSession,
  useSignOut,
} from '@/shared';
import { OwnPreferencesSync } from '@/modules/settings';
import styles from './family-shell.module.css';
import {
  activeDestination,
  navigationGroups,
  otherDestinations,
  tabDestinations,
} from './navigation';
import { useWaitingCount } from './use-waiting-count';

const EXIT = 'exit';
const MORE = 'more';
const QUEUE = '/confirmacoes';

export function FamilyShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const signOut = useSignOut();
  const session = useSession().data;
  const guard = useLeaveGuard();
  const [moreOpen, setMoreOpen] = useState(false);
  const familyId = session?.status === 'GUARDIAN' ? session.familyId : undefined;
  useFamilyRealtime(familyId);
  const waiting = useWaitingCount(familyId !== undefined);
  const counted = t('parents.nav.waitingBadge');
  const groups = navigationGroups.map((group) => ({
    ...group,
    items: group.items.map((item) =>
      item.key === QUEUE && waiting ? { ...item, count: waiting, countLabel: counted } : item,
    ),
  }));
  // Five items share one narrow row, so the longest name is shortened there.
  const tabs = tabDestinations.map((item) =>
    item.key === QUEUE
      ? {
          ...item,
          label: t('parents.nav.queueShort'),
          ...(waiting ? { badgeLabel: String(waiting), badgeDescription: counted } : {}),
        }
      : item,
  );

  const exit = { key: EXIT, label: t('parents.nav.exit'), iconName: 'log-out' as const };
  const active = activeDestination(path);
  const activeTab = tabDestinations.some((item) => item.key === active) ? active : MORE;

  function open(key: string) {
    setMoreOpen(false);
    if (key === MORE) setMoreOpen(true);
    else guard.request(() => (key === EXIT ? signOut() : router.push(key)));
  }

  return (
    <div className={styles.shell}>
      {session?.status === 'GUARDIAN' ? (
        <OwnPreferencesSync guardianId={session.guardianId} />
      ) : null}
      <a className={sharedStyles.skip} href="#conteudo">
        {t('common.a11yNav.skipToContent')}
      </a>
      <div className={styles.side}>
        <SideNav
          header={
            <div className={styles.brand}>
              <BrandMark />
            </div>
          }
          groups={[...groups, { key: 'session', items: [exit] }]}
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
          items={[...tabs, { key: MORE, label: t('parents.nav.more'), iconName: 'menu' }]}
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
