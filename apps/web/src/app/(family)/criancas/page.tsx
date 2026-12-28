import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { ChildrenScreen } from '@/modules/children';

export const metadata: Metadata = { title: t('parents.titles.children') };

export default function ChildrenPage() {
  return <ChildrenScreen />;
}
