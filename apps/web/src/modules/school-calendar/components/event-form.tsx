'use client';

import {
  schoolEventChangesSchema,
  schoolEventTypes,
  type Child,
  type SchoolEvent,
} from '@app/domain';
import { t } from '@app/i18n';
import { Banner, Button, SegmentedControl, TextField, TimeField } from '@app/ui-web';
import { useEffect, useRef, useState } from 'react';
import { errorMessage, Form, sharedStyles, useFieldErrors, useSimpleMode } from '@/shared';
import { eventTypes } from '../event-types';
import type { EventFields } from '../view-models/use-agenda';
import { DateField } from './date-field';
import { KeptTasksNotice } from './kept-tasks-notice';
import styles from './agenda.module.css';

const STEPS = ['type', 'title', 'date', 'child'] as const;
type Step = (typeof STEPS)[number];

type Errors = { title?: string; day?: string };

function validate(title: string, day: string): Errors {
  return {
    ...(schoolEventChangesSchema.safeParse({ title }).success
      ? {}
      : { title: t('parents.agenda.titleInvalid') }),
    ...(schoolEventChangesSchema.safeParse({ day }).success
      ? {}
      : { day: t('parents.agenda.dateInvalid') }),
  };
}

export function EventForm({
  initial,
  childList,
  pending,
  failure,
  onSubmit,
  onCancel,
}: {
  initial?: SchoolEvent | undefined;
  childList: Child[];
  pending: boolean;
  failure: unknown;
  onSubmit: (fields: EventFields) => Promise<unknown>;
  onCancel: () => void;
}) {
  const simple = useSimpleMode();
  const [type, setType] = useState(initial?.type ?? 'EVENT');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [day, setDay] = useState(initial?.day ?? '');
  const [startTime, setStartTime] = useState(initial?.startTime ?? '');
  const [childId, setChildId] = useState(initial?.childId ?? childList[0]?.id ?? '');
  const { errors, setErrors, correcting } = useFieldErrors<keyof Errors>();
  const [stepIndex, setStepIndex] = useState(0);
  const fields = useRef<HTMLDivElement>(null);
  const lastStep = !simple || stepIndex === STEPS.length - 1;
  const shows = (step: Step) => !simple || STEPS[stepIndex] === step;

  useEffect(() => {
    fields.current?.querySelector<HTMLElement>('input, button[tabindex="0"]')?.focus();
  }, [stepIndex]);

  function submit() {
    const found = validate(title, day);
    const blocking: Errors = {
      ...(shows('title') && found.title ? { title: found.title } : {}),
      ...(shows('date') && found.day ? { day: found.day } : {}),
    };
    setErrors(blocking);
    if (Object.keys(blocking).length > 0) return;
    if (!lastStep) return setStepIndex(stepIndex + 1);
    return onSubmit({
      childId,
      type,
      title: title.trim(),
      day,
      startTime: startTime || undefined,
    });
  }

  return (
    <Form onSubmit={submit}>
      {simple ? (
        <p className={sharedStyles.muted}>
          {t('parents.agenda.wizardStep', { current: stepIndex + 1, total: STEPS.length })}
        </p>
      ) : null}
      <div ref={fields} className={sharedStyles.stack}>
        {shows('type') ? (
          <SegmentedControl
            label={t('parents.agenda.typeRequired')}
            value={type}
            options={schoolEventTypes.map((value) => ({ value, label: eventTypes[value].label }))}
            onValueChange={setType}
          />
        ) : null}
        {shows('title') ? (
          <TextField
            label={t('parents.agenda.nameRequired')}
            value={title}
            onChangeText={correcting(setTitle, 'title')}
            helperText={t('parents.agenda.namePlaceholder')}
            {...(errors.title ? { error: errors.title } : {})}
          />
        ) : null}
        {shows('date') ? (
          <>
            <DateField
              label={t('parents.agenda.dateRequired')}
              value={day}
              onValueChange={correcting(setDay, 'day')}
              error={errors.day}
            />
            <TimeField
              label={t('parents.agenda.timeOptional')}
              value={startTime}
              onValueChange={setStartTime}
              helperText={t('parents.agenda.timeHint')}
            />
          </>
        ) : null}
        {shows('child') ? (
          <div className={styles.pills}>
            <SegmentedControl
              label={t('parents.agenda.childRequired')}
              value={childId}
              options={childList.map((child) => ({ value: child.id, label: child.nickname }))}
              onValueChange={setChildId}
            />
          </div>
        ) : null}
      </div>
      {initial && day && day !== initial.day ? (
        <KeptTasksNotice eventId={initial.id} message={t('parents.agenda.keptTasksMoved')} />
      ) : null}
      {failure ? <Banner tone="danger" message={errorMessage(failure)} /> : null}
      <div className={sharedStyles.actions}>
        {simple && stepIndex > 0 ? (
          <Button
            variant="secondary"
            label={t('common.actions.back')}
            onPress={() => setStepIndex(stepIndex - 1)}
          />
        ) : null}
        <Button
          submit
          label={lastStep ? t('parents.agenda.save') : t('parents.agenda.next')}
          loading={pending}
        />
        <Button variant="secondary" label={t('common.actions.cancel')} onPress={onCancel} />
      </div>
    </Form>
  );
}
