import { t } from '@app/i18n';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DayScreen, isIsoDay } from '@/modules/dashboard';

export const metadata: Metadata = { title: t('parents.titles.day') };

export default async function DayPage({
  params,
  searchParams,
}: {
  params: Promise<{ date: string }>;
  searchParams: Promise<{ crianca?: string }>;
}) {
  const { date } = await params;
  if (!isIsoDay(date)) notFound();
  const { crianca } = await searchParams;
  return <DayScreen day={date} childId={crianca} />;
}
