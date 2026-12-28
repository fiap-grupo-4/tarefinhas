import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { AgendaScreen } from '@/modules/school-calendar';

export const metadata: Metadata = { title: t('parents.titles.agenda') };

export default function AgendaPage() {
  return <AgendaScreen />;
}
