import { t } from '@app/i18n';
import type { IconName } from '@app/icons';

export interface Destination {
  key: string;
  label: string;
  iconName: IconName;
}

const destination = (key: string, label: string, iconName: IconName): Destination => ({
  key,
  label,
  iconName,
});

const panel = destination('/painel', t('parents.nav.panel'), 'layout-dashboard');
const queue = destination('/confirmacoes', t('parents.nav.queue'), 'check-check');
const alerts = destination('/avisos', t('parents.nav.alerts'), 'bell');
const tasks = destination('/tarefas', t('parents.nav.tasks'), 'list');
const agenda = destination('/agenda', t('parents.nav.agenda'), 'calendar');
const rewards = destination('/recompensas', t('parents.nav.rewards'), 'gift');
const settings = destination('/configuracoes', t('parents.nav.settings'), 'sliders-horizontal');
const children = destination('/criancas', t('parents.nav.children'), 'backpack');
const family = destination('/familia', t('parents.nav.family'), 'users');

export const navigationGroups = [
  { key: 'day', label: t('parents.nav.dayToDay'), items: [panel, queue, alerts] },
  { key: 'routine', label: t('parents.nav.routine'), items: [tasks, agenda, rewards, settings] },
  { key: 'family', label: t('parents.nav.family'), items: [children, family] },
];

/** The narrow screen shows these; the rest is behind "Mais". */
export const tabDestinations = [panel, queue, tasks, alerts];

export const otherDestinations = [agenda, rewards, settings, children, family];

export function activeDestination(path: string): string {
  const found = navigationGroups
    .flatMap((group) => group.items)
    .find((item) => path === item.key || path.startsWith(`${item.key}/`));
  return found?.key ?? '';
}
