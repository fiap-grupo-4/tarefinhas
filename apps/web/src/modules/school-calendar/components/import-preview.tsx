'use client';

import type { Child, SchoolEvent } from '@app/domain';
import { t } from '@app/i18n';
import { Banner, Button, Heading, SegmentedControl } from '@app/ui-web';
import { useState } from 'react';
import { QueryState, sharedStyles } from '@/shared';
import { eventTypeOf } from '../agenda-rules';
import { formatShortDay } from '../dates';
import { eventTypes } from '../event-types';
import type { IcsEvent, IcsResult } from '../ics';
import { useEvents } from '../view-models/use-agenda';
import { isInAgenda, useImportEvents } from '../view-models/use-import';
import styles from './agenda.module.css';
import { ChoiceRow } from './choice-row';

type Calendar = Extract<IcsResult, { ok: true }>;

function Skipped({ skipped }: { skipped: Calendar['skipped'] }) {
  if (skipped.length === 0) return null;
  return (
    <>
      <Heading level={3}>{t('parents.agenda.skippedTitle')}</Heading>
      <ul>
        {skipped.map(({ title, reason }, index) => (
          <li key={index}>
            {`${title || t('parents.agenda.untitled')}: ${t(`parents.agenda.skip.${reason}`)}`}
          </li>
        ))}
      </ul>
    </>
  );
}

function eventDetails(event: IcsEvent, repeated: boolean) {
  return [
    formatShortDay(event.day),
    event.startTime ?? t('parents.agenda.allDay'),
    eventTypes[eventTypeOf(event.title)].label,
    event.multiDay ? t('parents.agenda.multiDay') : undefined,
    repeated ? t('parents.agenda.inAgenda') : undefined,
  ]
    .filter(Boolean)
    .join(' · ');
}

export function ImportPreview({
  calendar,
  childList,
  onImported,
  onCancel,
}: {
  calendar: Calendar;
  childList: Child[];
  onImported: (message: string, firstDay: string) => void;
  onCancel: () => void;
}) {
  const [childId, setChildId] = useState(childList[0]?.id ?? '');
  // Positions whose box differs from the default: new events checked, repeated ones not.
  const [flipped, setFlipped] = useState<ReadonlySet<number>>(new Set());
  const days = calendar.events.map((event) => event.day).sort();
  const agenda = useEvents(days[0] ?? '', days.at(-1) ?? '');
  const childName = childList.find((child) => child.id === childId)?.nickname ?? '';
  const imports = useImportEvents(({ imported, failed }, events) => {
    setFlipped(new Set());
    if (failed.length === 0) {
      const message = t('parents.agenda.imported', { kid: childName, count: imported });
      onImported(message, events[0]?.day ?? '');
    }
  });
  const { result } = imports;

  function toggle(index: number) {
    const next = new Set(flipped);
    if (!next.delete(index)) next.add(index);
    setFlipped(next);
  }

  function preview(existing: SchoolEvent[]) {
    const rows = calendar.events.map((event, index) => {
      const repeated = isInAgenda(event, childId, existing);
      return { event, repeated, checked: flipped.has(index) === repeated };
    });
    const chosen = rows.filter((row) => row.checked).map((row) => row.event);
    const repeated = rows.filter((row) => row.repeated).length;
    return (
      <>
        {repeated > 0 ? (
          <p className={sharedStyles.muted}>
            {t(repeated === 1 ? 'parents.agenda.alreadyThere' : 'parents.agenda.alreadyThereMany', {
              count: repeated,
            })}
          </p>
        ) : null}
        <div className={styles.pills}>
          <SegmentedControl
            label={t('parents.agenda.importTo')}
            value={childId}
            options={childList.map((child) => ({ value: child.id, label: child.nickname }))}
            onValueChange={(next) => {
              setChildId(next);
              setFlipped(new Set());
            }}
          />
        </div>
        <ul className={sharedStyles.list}>
          {rows.map((row, index) => (
            <li key={index}>
              <ChoiceRow
                title={row.event.title}
                details={eventDetails(row.event, row.repeated)}
                checked={row.checked}
                onToggle={() => toggle(index)}
              />
            </li>
          ))}
        </ul>
        <Skipped skipped={calendar.skipped} />
        {result && result.failed.length > 0 ? (
          <Banner
            tone="danger"
            message={t('parents.agenda.importPartial', {
              count: result.imported,
              titles: result.failed.join(', '),
            })}
          />
        ) : null}
        <div className={sharedStyles.actions}>
          <Button
            label={t('parents.agenda.importSelected', { count: chosen.length })}
            disabled={chosen.length === 0}
            loading={imports.pending}
            onPress={() => imports.run(childId, chosen)}
          />
          <Button variant="secondary" label={t('common.actions.cancel')} onPress={onCancel} />
        </div>
      </>
    );
  }

  const found = calendar.events.length;
  return (
    <div className={sharedStyles.stack}>
      <p className={sharedStyles.text}>
        {t(found === 1 ? 'parents.agenda.importFoundOne' : 'parents.agenda.importFound', {
          count: found,
        })}
      </p>
      {found === 0 ? (
        <>
          <Skipped skipped={calendar.skipped} />
          <div>
            <Button variant="secondary" label={t('common.actions.cancel')} onPress={onCancel} />
          </div>
        </>
      ) : (
        <QueryState query={agenda}>{preview}</QueryState>
      )}
    </div>
  );
}
