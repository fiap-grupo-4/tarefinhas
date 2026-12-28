'use client';

import type { Category } from '@app/application';
import type { Child, Recurrence } from '@app/domain';
import { t } from '@app/i18n';
import type { IconName } from '@app/icons';
import {
  Button,
  Checkbox,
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

export interface FieldProps {
  values: TaskFormValues;
  errors: TaskFormErrors;
  onChange: (patch: Partial<TaskFormValues>) => void;
}

const message = (errors: TaskFormErrors, field: keyof TaskFormErrors) => {
  const code = errors[field];
  return code ? errorMessages[code] : undefined;
};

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
        required
        {...optionalError(message(errors, 'title'))}
      />
      <IconPicker
        label={t('parents.tasks.icon')}
        options={taskIcons}
        optionLabels={taskIconLabels}
        value={values.icon as IconName}
        onValueChange={(icon) => onChange({ icon })}
        {...optionalError(message(errors, 'icon'))}
      />
      <Select
        label={t('parents.tasks.category')}
        helperText={t('parents.tasks.categoryHint')}
        options={categories.map((category) => ({ value: category.id, label: category.name }))}
        value={values.categoryId}
        onValueChange={(categoryId) => onChange({ categoryId })}
        {...optionalError(message(errors, 'categoryId'))}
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
      <ChildrenCheckboxes
        familyChildren={familyChildren}
        selected={values.childIds}
        error={message(errors, 'childIds')}
        onChange={(childIds) => onChange({ childIds })}
      />
      <SegmentedControl
        label={t('parents.tasks.recurrence')}
        options={recurrenceOptions}
        value={values.recurrenceType}
        onValueChange={(recurrenceType: Recurrence['type']) => onChange({ recurrenceType })}
      />
      {values.recurrenceType === 'ONCE' ? (
        <TextField
          label={t('parents.tasks.dateLabel')}
          placeholder="AAAA-MM-DD"
          value={values.date}
          onChangeText={(date) => onChange({ date })}
          {...optionalError(message(errors, 'date'))}
        />
      ) : null}
      {values.recurrenceType === 'WEEKDAYS' ? (
        <WeekdayCheckboxes
          selected={values.weekdays}
          error={message(errors, 'weekdays')}
          onChange={(weekdays) => onChange({ weekdays })}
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
          {...optionalError(message(errors, 'time'))}
        />
      ) : null}
    </div>
  );
}

export function StepsSupportFields({ values, errors, onChange }: FieldProps) {
  const stepsError = message(errors, 'steps');
  return (
    <div className={sharedStyles.stack}>
      <fieldset className={sharedStyles.stack}>
        <legend>{t('parents.tasks.stepsOptional')}</legend>
        {values.steps.map((step, index) => (
          <div key={step.id} className={sharedStyles.identity}>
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
            <IconButton
              accessibilityLabel={t('parents.tasks.removeStep', { number: index + 1 })}
              iconName="trash"
              variant="secondary"
              onPress={() =>
                onChange({ steps: values.steps.filter((current) => current.id !== step.id) })
              }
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
        {...optionalError(message(errors, 'timerMinutes'))}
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
        min={0}
        max={MAX_POINTS}
        step={POINTS_STEP}
        onValueChange={(points) => onChange({ points })}
      />
      <SegmentedControl
        label={t('parents.tasks.choice')}
        options={choiceOptions}
        value={values.choice}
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
  const selected = values.groupMemberIds;
  const toggle = (taskId: string, checked: boolean) =>
    onChange({
      groupMemberIds: checked ? [...selected, taskId] : selected.filter((id) => id !== taskId),
    });
  return (
    <div className={sharedStyles.stack}>
      <TextField
        label={t('parents.tasks.groupTitleLabel')}
        value={values.groupTitle}
        onChangeText={(groupTitle) => onChange({ groupTitle })}
        {...optionalError(message(errors, 'groupTitle'))}
      />
      <fieldset className={sharedStyles.stack}>
        <legend>{t('parents.tasks.groupMembersLabel')}</legend>
        {candidates.length === 0 ? (
          <p className={sharedStyles.muted}>{t('parents.tasks.groupNoCandidates')}</p>
        ) : null}
        {candidates.map((candidate, index) => {
          const checked = selected.includes(candidate.id);
          return (
            <Checkbox
              key={candidate.id}
              label={candidate.title}
              checked={checked}
              disabled={!checked && selected.length >= 2}
              onCheckedChange={(next) => toggle(candidate.id, next)}
              {...(index === 0 ? optionalError(message(errors, 'groupMemberIds')) : {})}
            />
          );
        })}
      </fieldset>
    </div>
  );
}

function ChildrenCheckboxes({
  familyChildren,
  selected,
  error,
  onChange,
}: {
  familyChildren: Child[];
  selected: string[];
  error: string | undefined;
  onChange: (childIds: string[]) => void;
}) {
  if (familyChildren.length === 0) {
    return <p className={sharedStyles.muted}>{t('parents.tasks.childrenEmpty')}</p>;
  }
  return (
    <fieldset className={sharedStyles.stack}>
      <legend>{t('parents.tasks.who')}</legend>
      {familyChildren.map((child, index) => (
        <Checkbox
          key={child.id}
          label={child.nickname}
          checked={selected.includes(child.id)}
          onCheckedChange={(checked) =>
            onChange(
              checked
                ? [...selected, child.id]
                : selected.filter((childId) => childId !== child.id),
            )
          }
          {...(index === 0 ? optionalError(error) : {})}
        />
      ))}
    </fieldset>
  );
}

function WeekdayCheckboxes({
  selected,
  error,
  onChange,
}: {
  selected: number[];
  error: string | undefined;
  onChange: (days: number[]) => void;
}) {
  return (
    <fieldset className={sharedStyles.stack}>
      <legend>{t('parents.tasks.weekdays')}</legend>
      {weekdayOptions.map((day, index) => (
        <Checkbox
          key={day.value}
          label={day.long}
          checked={selected.includes(day.value)}
          onCheckedChange={(checked) =>
            onChange(
              checked ? [...selected, day.value] : selected.filter((value) => value !== day.value),
            )
          }
          {...(index === 0 ? optionalError(error) : {})}
        />
      ))}
    </fieldset>
  );
}

/** The field props take the error only when there is one, so ui-web does not mark it invalid. */
function optionalError(error: string | undefined) {
  return error ? { error } : {};
}
