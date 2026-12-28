'use client';

import type { Category } from '@app/application';
import type { Child, Recurrence } from '@app/domain';
import { t } from '@app/i18n';
import type { IconName } from '@app/icons';
import { useEffect, useRef } from 'react';
import {
  Button,
  IconButton,
  IconPicker,
  SegmentedControl,
  Select,
  Stepper,
  TextField,
  TimeField,
} from '@app/ui-web';
import { sharedStyles } from '@/shared';
import {
  choiceOptions,
  confirmationOptions,
  errorMessages,
  MAX_POINTS,
  POINTS_STEP,
  recurrenceOptions,
  supportOptions,
  taskIconLabels,
  taskIcons,
  timingOptions,
  weekdayOptions,
} from '../catalog';
import { newStepDraft, type TaskFormErrors, type TaskFormValues } from '../task-form';
import styles from './tasks.module.css';

export interface FieldProps {
  values: TaskFormValues;
  errors: TaskFormErrors;
  onChange: (patch: Partial<TaskFormValues>) => void;
}

const messageOf = (errors: TaskFormErrors, field: keyof TaskFormErrors) => {
  const code = errors[field];
  return code ? errorMessages[code] : undefined;
};

/** The error text sits beside the field and is announced; ui-web fields get `error` directly. */
const optionalError = (error: string | undefined) => (error ? { error } : {});

export function BasicsFields({
  values,
  errors,
  onChange,
  categories,
}: FieldProps & { categories: Category[] }) {
  return (
    <div className={sharedStyles.stack}>
      <TextField
        label={t('parents.tasks.nameRequired')}
        value={values.title}
        onChangeText={(title) => onChange({ title })}
        helperText={t('parents.tasks.nameHint')}
        placeholder={t('parents.tasks.namePlaceholder')}
        autoComplete="off"
        {...optionalError(messageOf(errors, 'title'))}
      />
      <IconPicker
        label={t('parents.tasks.icon')}
        options={taskIcons}
        optionLabels={taskIconLabels}
        value={values.icon as IconName}
        onValueChange={(icon) => onChange({ icon })}
        {...optionalError(messageOf(errors, 'icon'))}
      />
      <Select
        label={t('parents.tasks.category')}
        helperText={t('parents.tasks.categoryHint')}
        options={categories.map((category) => ({ value: category.id, label: category.name }))}
        value={values.categoryId}
        onValueChange={(categoryId) => onChange({ categoryId })}
        {...optionalError(messageOf(errors, 'categoryId'))}
      />
    </div>
  );
}

export function WhoWhenFields({
  values,
  errors,
  onChange,
  familyChildren,
}: FieldProps & { familyChildren: Child[] }) {
  return (
    <div className={sharedStyles.stack}>
      {familyChildren.length === 0 ? (
        <p className={sharedStyles.muted}>{t('parents.tasks.childrenEmpty')}</p>
      ) : (
        <PillSet
          legend={t('parents.tasks.who')}
          options={familyChildren.map((child) => ({
            id: child.id,
            label: child.archived
              ? t('parents.tasks.archivedChild', { name: child.nickname })
              : child.nickname,
          }))}
          selected={values.childIds}
          error={messageOf(errors, 'childIds')}
          onChange={(childIds) => onChange({ childIds })}
        />
      )}
      <SegmentedControl
        label={t('parents.tasks.recurrence')}
        options={recurrenceOptions}
        value={values.recurrenceType}
        onValueChange={(recurrenceType: Recurrence['type']) => onChange({ recurrenceType })}
      />
      {values.recurrenceType === 'ONCE' ? (
        <TextField
          label={t('parents.tasks.dateLabel')}
          placeholder={t('parents.tasks.datePlaceholder')}
          value={values.date}
          onChangeText={(date) => onChange({ date })}
          {...optionalError(messageOf(errors, 'date'))}
        />
      ) : null}
      {values.recurrenceType === 'WEEKDAYS' ? (
        <PillSet
          legend={t('parents.tasks.weekdays')}
          options={weekdayOptions.map((day) => ({ id: String(day.value), label: day.long }))}
          selected={values.weekdays.map(String)}
          error={messageOf(errors, 'weekdays')}
          onChange={(days) => onChange({ weekdays: days.map(Number) })}
        />
      ) : null}
      {values.recurrenceType === 'WEEKLY' ? (
        <Select
          label={t('parents.tasks.weekdayLabel')}
          options={weekdayOptions.map((day) => ({ value: String(day.value), label: day.long }))}
          value={String(values.weekday)}
          onValueChange={(weekday) => onChange({ weekday: Number(weekday) })}
        />
      ) : null}
      <SegmentedControl
        label={t('parents.tasks.period')}
        options={timingOptions}
        value={values.timing}
        onValueChange={(timing) => onChange({ timing })}
      />
      {values.timing === 'EXACT' ? (
        <TimeField
          label={t('parents.tasks.time')}
          value={values.time}
          onValueChange={(time) => onChange({ time })}
          {...optionalError(messageOf(errors, 'time'))}
        />
      ) : null}
    </div>
  );
}

export function StepsSupportFields({ values, errors, onChange }: FieldProps) {
  const stepsError = messageOf(errors, 'steps');
  const stepsRef = useRef<HTMLFieldSetElement>(null);
  // The removed step's button leaves the page, so the focus moves to the step that took its place.
  const removedAt = useRef<number | undefined>(undefined);
  useEffect(() => {
    const index = removedAt.current;
    const fieldset = stepsRef.current;
    if (index === undefined || !fieldset) return;
    removedAt.current = undefined;
    const next = fieldset.querySelectorAll<HTMLInputElement>('input')[index];
    if (next) next.focus();
    else {
      const buttons = fieldset.querySelectorAll<HTMLButtonElement>('button');
      buttons[buttons.length - 1]?.focus();
    }
  });
  return (
    <div className={sharedStyles.stack}>
      <fieldset ref={stepsRef} className={`${styles.fieldset} ${sharedStyles.stack}`}>
        <legend>{t('parents.tasks.stepsOptional')}</legend>
        {values.steps.map((step, index) => (
          <div key={step.id} className={styles.stepRow}>
            <div className={styles.stepField}>
              <TextField
                label={t('parents.tasks.stepLabel', { number: index + 1 })}
                placeholder={t('parents.tasks.stepHint')}
                value={step.text}
                onChangeText={(text) =>
                  onChange({
                    steps: values.steps.map((current) =>
                      current.id === step.id ? { ...current, text } : current,
                    ),
                  })
                }
                {...optionalError(step.text.trim() ? undefined : stepsError)}
              />
            </div>
            <IconButton
              accessibilityLabel={t('parents.tasks.removeStep', { number: index + 1 })}
              iconName="trash"
              variant="secondary"
              onPress={() => {
                removedAt.current = index;
                onChange({ steps: values.steps.filter((current) => current.id !== step.id) });
              }}
            />
          </div>
        ))}
        <div>
          <Button
            variant="secondary"
            iconName="plus"
            label={t('parents.tasks.addStep')}
            onPress={() => onChange({ steps: [...values.steps, newStepDraft()] })}
          />
        </div>
      </fieldset>
      <SegmentedControl
        label={t('parents.tasks.support')}
        options={supportOptions}
        value={values.supportLevel}
        onValueChange={(supportLevel) => onChange({ supportLevel })}
      />
      <TextField
        label={t('parents.tasks.suggestedTimeMin')}
        helperText={t('parents.tasks.timeHint')}
        keyboardType="numeric"
        value={values.timerMinutes}
        onChangeText={(timerMinutes) => onChange({ timerMinutes })}
        {...optionalError(messageOf(errors, 'timerMinutes'))}
      />
    </div>
  );
}

export function ConfirmationFields({
  values,
  errors,
  onChange,
  groupLocked,
  groupCandidates,
}: FieldProps & { groupLocked: boolean; groupCandidates: { id: string; title: string }[] }) {
  return (
    <div className={sharedStyles.stack}>
      <SegmentedControl
        label={t('parents.tasks.whoConfirms')}
        helperText={t('parents.tasks.confirmationHint')}
        options={confirmationOptions}
        value={values.confirmationLevel}
        onValueChange={(confirmationLevel) => onChange({ confirmationLevel })}
      />
      <Stepper
        label={t('parents.tasks.pointsRange')}
        value={values.points}
        increaseLabel={t('parents.tasks.pointsIncrease')}
        decreaseLabel={t('parents.tasks.pointsDecrease')}
        min={0}
        max={MAX_POINTS}
        step={POINTS_STEP}
        onValueChange={(points) => onChange({ points })}
      />
      <SegmentedControl
        label={t('parents.tasks.choice')}
        options={choiceOptions}
        value={values.choice}
        disabled={groupLocked}
        onValueChange={(choice) => onChange({ choice })}
      />
      {values.choice === 'GROUP' && groupLocked ? (
        <p className={sharedStyles.muted}>{t('parents.tasks.groupAlreadyPart')}</p>
      ) : null}
      {values.choice === 'GROUP' && !groupLocked ? (
        <GroupFields
          values={values}
          errors={errors}
          onChange={onChange}
          candidates={groupCandidates}
        />
      ) : null}
    </div>
  );
}

function GroupFields({
  values,
  errors,
  onChange,
  candidates,
}: FieldProps & { candidates: { id: string; title: string }[] }) {
  return (
    <div className={sharedStyles.stack}>
      <TextField
        label={t('parents.tasks.groupTitleLabel')}
        value={values.groupTitle}
        onChangeText={(groupTitle) => onChange({ groupTitle })}
        {...optionalError(messageOf(errors, 'groupTitle'))}
      />
      {candidates.length === 0 ? (
        <p className={sharedStyles.muted}>{t('parents.tasks.groupNoCandidates')}</p>
      ) : (
        <PillSet
          legend={t('parents.tasks.groupMembersLabel')}
          options={candidates.map((candidate) => ({ id: candidate.id, label: candidate.title }))}
          selected={values.groupMemberIds}
          max={2}
          error={messageOf(errors, 'groupMemberIds')}
          onChange={(groupMemberIds) => onChange({ groupMemberIds })}
        />
      )}
    </div>
  );
}

/**
 * Several options chosen at once, as toggle pills in a fieldset. The first pill carries
 * `aria-invalid` so the form focuses it after a refused submit.
 */
function PillSet({
  legend,
  options,
  selected,
  max,
  error,
  onChange,
}: {
  legend: string;
  options: { id: string; label: string }[];
  selected: string[];
  max?: number;
  error: string | undefined;
  onChange: (selected: string[]) => void;
}) {
  const full = max !== undefined && selected.length >= max;
  return (
    <fieldset className={styles.fieldset}>
      <legend>{legend}</legend>
      <div className={styles.pillGroup}>
        {options.map((option, index) => {
          const isOn = selected.includes(option.id);
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isOn}
              disabled={!isOn && full}
              aria-invalid={error && index === 0 ? true : undefined}
              className={`${styles.pillToggle} ${isOn ? styles.pillSelected : ''}`}
              onClick={() =>
                onChange(
                  isOn ? selected.filter((id) => id !== option.id) : [...selected, option.id],
                )
              }
            >
              {option.label}
            </button>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className={styles.errorText}>
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
