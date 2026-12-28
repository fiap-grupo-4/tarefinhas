'use client';

import type { Category } from '@app/application';
import type { Child } from '@app/domain';
import { t, type MessageKey } from '@app/i18n';
import { Banner, Button, Heading, Surface, TaskCard } from '@app/ui-web';
import { type KeyboardEvent, type MouseEvent, useState } from 'react';
import { iconFor } from '../catalog';
import { RefusalNotice } from './refusal-notice';
import styles from './tasks.module.css';
import { errorMessage, failureCode, Form, sharedStyles, useSimpleMode } from '@/shared';
import {
  validateTaskForm,
  type TaskFormErrors,
  type TaskFormField,
  type TaskFormValues,
} from '../task-form';
import {
  BasicsFields,
  ConfirmationFields,
  StepsSupportFields,
  WhoWhenFields,
} from './task-form-fields';

export interface TaskFormOptions {
  categories: Category[];
  familyChildren: Child[];
  /** `AAAA-MM-DD`, the earliest day a new one-off date can take. */
  today: string;
  /** The one-off date already saved, which may stay even when it is in the past. */
  savedDate: string | undefined;
  /** Ungrouped tasks that can join a new choice group with this one. */
  groupCandidates: { id: string; title: string }[];
}

type SectionKey = 'what' | 'whoWhen' | 'steps' | 'confirm';

/** A conflict's way out, named for the guardian. */
export interface ConflictRecovery {
  label: string;
  run: () => unknown;
}

// Each simple-mode step asks only for the fields in it, so an error never hides behind a later step.
const SECTIONS: { key: SectionKey; title: MessageKey; fields: TaskFormField[] }[] = [
  {
    key: 'what',
    title: 'parents.tasks.sectionWhat',
    fields: ['title', 'icon', 'categoryId'],
  },
  {
    key: 'whoWhen',
    title: 'parents.tasks.sectionWhoWhen',
    fields: ['childIds', 'date', 'weekdays', 'time'],
  },
  {
    key: 'steps',
    title: 'parents.tasks.sectionSteps',
    fields: ['steps', 'timerMinutes'],
  },
  {
    key: 'confirm',
    title: 'parents.tasks.sectionConfirm',
    fields: ['groupTitle', 'groupMemberIds'],
  },
];

interface TaskFormProps {
  initial: TaskFormValues;
  options: TaskFormOptions;
  /** The task already belongs to a choice group, which the form cannot change. */
  groupLocked: boolean;
  submitLabel: string;
  pending: boolean;
  failure: unknown;
  onSubmit: (values: TaskFormValues) => Promise<unknown>;
  /** What a conflict offers: the current saved values, or the task the create made. */
  conflictRecovery?: ConflictRecovery | undefined;
  conflictHint: string;
}

function previewHeading(values: TaskFormValues, familyChildren: Child[]) {
  const first = familyChildren.find((child) => values.childIds.includes(child.id));
  return first
    ? t('parents.tasks.childPreview', { name: first.nickname })
    : t('parents.tasks.previewFallback');
}

function firstSectionWithError(errors: TaskFormErrors) {
  const index = SECTIONS.findIndex((section) =>
    section.fields.some((field) => errors[field] !== undefined),
  );
  return index < 0 ? 0 : index;
}

/**
 * A double click's second press, or a held Enter, is the same gesture as the first one. On the
 * wizard that gesture would move from "Continuar" to "Salvar" and save a step the guardian never
 * saw, so those presses do not submit.
 */
function ignoreRepeatedSubmit(event: MouseEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>) {
  if ('detail' in event && event.detail > 1 && isSubmitButton(event.target)) event.preventDefault();
  if ('key' in event && event.key === 'Enter' && event.repeat) event.preventDefault();
}

function isSubmitButton(target: EventTarget) {
  return target instanceof Element && target.closest('button[type="submit"]') !== null;
}

/** An error goes away as soon as the field it names changes. */
function clearErrorsFor(errors: TaskFormErrors, patch: Partial<TaskFormValues>) {
  const kept = { ...errors };
  for (const field of Object.keys(patch) as TaskFormField[]) delete kept[field];
  return kept;
}

export function TaskForm({
  initial,
  options,
  groupLocked,
  submitLabel,
  pending,
  failure,
  onSubmit,
  conflictRecovery,
  conflictHint,
}: TaskFormProps) {
  const simple = useSimpleMode();
  const validation = { groupLocked, today: options.today, savedDate: options.savedDate };
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<TaskFormErrors>({});
  const [step, setStep] = useState(0);

  function change(patch: Partial<TaskFormValues>) {
    setValues((current) => ({ ...current, ...patch }));
    setErrors((current) => clearErrorsFor(current, patch));
  }

  function save() {
    const found = validateTaskForm(values, validation);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      if (simple) setStep(firstSectionWithError(found));
      return undefined;
    }
    return onSubmit(values);
  }

  function submit() {
    const last = step === SECTIONS.length - 1;
    if (!simple || last) return save();
    const found = validateTaskForm(values, validation);
    const sectionFields = SECTIONS[step]?.fields ?? [];
    const sectionInvalid = sectionFields.some((field) => found[field] !== undefined);
    setErrors(found);
    if (!sectionInvalid) setStep(step + 1);
    return undefined;
  }

  const shown = simple ? SECTIONS.slice(step, step + 1) : SECTIONS;
  const last = step === SECTIONS.length - 1;

  return (
    <div onClickCapture={ignoreRepeatedSubmit} onKeyDownCapture={ignoreRepeatedSubmit}>
      <Form onSubmit={submit}>
        {failure ? (
          <RefusalNotice cause={failure}>
            <Banner
              tone="danger"
              message={failureCode(failure) === 'CONFLICT' ? conflictHint : errorMessage(failure)}
              {...(failureCode(failure) === 'CONFLICT' && conflictRecovery
                ? { actionLabel: conflictRecovery.label, onAction: conflictRecovery.run }
                : {})}
            />
          </RefusalNotice>
        ) : null}
        {simple ? (
          <p className={sharedStyles.muted}>
            {t('parents.tasks.wizardStep', { current: step + 1, total: SECTIONS.length })}
          </p>
        ) : null}
        <div className={styles.layout}>
          <div className={styles.sections}>
            {shown.map((section) => (
              <Surface key={section.key} padding={5}>
                <section aria-label={t(section.title)} className={sharedStyles.stack}>
                  <div className={styles.sectionHeading}>
                    <Heading level={2}>{t(section.title)}</Heading>
                  </div>
                  {section.key === 'what' ? (
                    <BasicsFields
                      values={values}
                      errors={errors}
                      onChange={change}
                      categories={options.categories}
                    />
                  ) : null}
                  {section.key === 'whoWhen' ? (
                    <WhoWhenFields
                      values={values}
                      errors={errors}
                      onChange={change}
                      familyChildren={options.familyChildren}
                    />
                  ) : null}
                  {section.key === 'steps' ? (
                    <StepsSupportFields values={values} errors={errors} onChange={change} />
                  ) : null}
                  {section.key === 'confirm' ? (
                    <ConfirmationFields
                      values={values}
                      errors={errors}
                      onChange={change}
                      groupLocked={groupLocked}
                      groupCandidates={options.groupCandidates}
                    />
                  ) : null}
                </section>
              </Surface>
            ))}
          </div>
          {simple ? null : (
            <aside className={styles.aside} aria-label={t('parents.tasks.previewFallback')}>
              <Surface tone="vanilla" padding={4}>
                <div className={sharedStyles.stack}>
                  <Heading level={2}>{previewHeading(values, options.familyChildren)}</Heading>
                  <TaskCard
                    title={values.title.trim() || t('parents.tasks.namePlaceholder')}
                    iconName={iconFor(values.icon)}
                    status="PENDING"
                    statusLabel={t('parents.tasks.previewStatus')}
                    points={values.points}
                    pointsLabel={t('parents.tasks.pointsCount', { count: values.points })}
                  />
                  <p className={sharedStyles.muted}>{t('parents.tasks.previewNote')}</p>
                </div>
              </Surface>
            </aside>
          )}
        </div>
        <div className={sharedStyles.actions}>
          {simple && step > 0 ? (
            <Button
              variant="secondary"
              label={t('common.actions.back')}
              onPress={() => setStep(step - 1)}
            />
          ) : null}
          <Button
            submit
            label={simple && !last ? t('common.actions.continue') : submitLabel}
            loading={pending}
          />
        </div>
      </Form>
    </div>
  );
}
