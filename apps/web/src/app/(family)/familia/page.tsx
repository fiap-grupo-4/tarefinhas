import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { FamilyScreen } from '@/modules/family';

export const metadata: Metadata = { title: t('parents.titles.family') };

export default function FamilyPage() {
  return <FamilyScreen />;
}
