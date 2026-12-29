'use client';

import { Banner } from '@app/ui-web';
import { useExistingPreparation } from '../view-models/use-preparation';

/** Changing or deleting an event leaves its preparation tasks alone, which is worth saying. */
export function KeptTasksNotice({ eventId, message }: { eventId: string; message: string }) {
  const existing = useExistingPreparation(eventId);
  return existing.data?.length ? <Banner tone="warning" message={message} /> : null;
}
