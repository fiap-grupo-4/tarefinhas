import type { TaskInput } from '@app/application';
import {
  createPoints,
  periodForTime,
  type ConfirmationLevel,
  type Period,
  type Points,
  type Recurrence,
  type SupportLevel,
  type Task,
} from '@app/domain';

export type RecurrenceType = Recurrence['type'];
export type Timing = Period | 'EXACT';
export type ChoiceKind = 'NONE' | 'FREE_ORDER' | 'GROUP';

export interface StepDraft {
  id: string;
  text: string;
  /** Kept as stored: the form does not edit images. */
  image?: string;
}

export interface TaskFormValues {
  title: string;
  icon: string;
  categoryId: string;
  childIds: string[];
  recurrenceType: RecurrenceType;
  /** `dd/mm/aaaa` as typed, for a one-off task. */
  date: string;
  weekdays: number[];
  weekday: number;
  timing: Timing;
  /** `HH:mm`, when `timing` is `EXACT`. */
  time: string;
  /** Digits as typed; blank means no suggested time. */
  timerMinutes: string;
  steps: StepDraft[];
  supportLevel: SupportLevel;
  confirmationLevel: ConfirmationLevel;
  points: number;
  choice: ChoiceKind;
  /**
   * The flag the task had when it was loaded. Only a group keeps it: the choice control never
   * writes it, so moving the selection with the arrow keys cannot change it on the way.
   */
  freeOrderSaved: boolean;
  groupTitle: string;
  groupMemberIds: string[];
}

export type TaskFormField =
  | 'title'
  | 'icon'
  | 'categoryId'
  | 'childIds'
  | 'date'
  | 'weekdays'
  | 'time'
  | 'timerMinutes'
  | 'steps'
  | 'groupTitle'
  | 'groupMemberIds';

/** Error codes: the screen words them, so the rules stay free of copy. */
export type TaskFormErrorCode =
  | 'titleRequired'
  | 'titleTooLong'
  | 'iconRequired'
  | 'categoryRequired'
  | 'childrenRequired'
  | 'dateInvalid'
  | 'datePast'
  | 'daysRequired'
  | 'timeMissing'
  | 'timerInvalid'
  | 'stepRequired'
  | 'groupTitleRequired'
  | 'groupMembersRequired';

export type TaskFormErrors = Partial<Record<TaskFormField, TaskFormErrorCode>>;

const TITLE_MAX_LENGTH = 80;
const TIMER_MAX_MINUTES = 240;
const GROUP_MIN_OTHERS = 1;
const GROUP_MAX_OTHERS = 2;
const BR_DATE_PATTERN = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function newStepDraft(): StepDraft {
  return { id: crypto.randomUUID(), text: '' };
}

export function emptyTaskForm({ categoryId }: { categoryId: string }): TaskFormValues {
  return {
    title: '',
    icon: '',
    categoryId,
    childIds: [],
    recurrenceType: 'DAILY',
    date: '',
    weekdays: [],
    weekday: 1,
    timing: 'MORNING',
    time: '',
    timerMinutes: '',
    steps: [],
    supportLevel: 'FULL',
    confirmationLevel: 'TRUST',
    points: 5,
    choice: 'NONE',
    freeOrderSaved: false,
    groupTitle: '',
    groupMemberIds: [],
  };
}

export function taskFormFromTask(task: Task, childIds: string[]): TaskFormValues {
  const recurrence = task.recurrence;
  return {
    title: task.title,
    icon: task.icon,
    categoryId: task.categoryId,
    childIds,
    recurrenceType: recurrence.type,
    date: recurrence.type === 'ONCE' ? formatBrDate(recurrence.date) : '',
    weekdays: recurrence.type === 'WEEKDAYS' ? [...recurrence.days] : [],
    weekday: recurrence.type === 'WEEKLY' ? recurrence.weekday : 1,
    timing: task.scheduledTime ? 'EXACT' : (task.period ?? 'MORNING'),
    time: task.scheduledTime ?? '',
    timerMinutes: task.timerMinutes?.toString() ?? '',
    steps: (task.steps ?? []).map((step) => ({
      id: step.id,
      text: step.text,
      ...(step.image === undefined ? {} : { image: step.image }),
    })),
    supportLevel: task.supportLevel,
    confirmationLevel: task.confirmationLevel,
    points: task.points,
    choice: task.choiceGroupId ? 'GROUP' : task.freeOrder ? 'FREE_ORDER' : 'NONE',
    freeOrderSaved: task.freeOrder,
    groupTitle: '',
    groupMemberIds: [],
  };
}

interface ValidationOptions {
  /** The task already belongs to a group, so the group fields are read only. */
  groupLocked?: boolean;
  /** `AAAA-MM-DD`. A one-off date in the past is refused, unless it is the date already saved. */
  today?: string;
  savedDate?: string | undefined;
}

export function validateTaskForm(
  form: TaskFormValues,
  options: ValidationOptions = {},
): TaskFormErrors {
  const errors: TaskFormErrors = {};
  const title = form.title.trim();
  if (!title) errors.title = 'titleRequired';
  else if (title.length > TITLE_MAX_LENGTH) errors.title = 'titleTooLong';
  if (!form.icon) errors.icon = 'iconRequired';
  if (!form.categoryId) errors.categoryId = 'categoryRequired';
  if (form.childIds.length === 0) errors.childIds = 'childrenRequired';
  if (form.recurrenceType === 'ONCE') {
    const date = parseBrDate(form.date);
    if (!date) errors.date = 'dateInvalid';
    else if (options.today && date < options.today && date !== options.savedDate) {
      errors.date = 'datePast';
    }
  }
  if (form.recurrenceType === 'WEEKDAYS' && form.weekdays.length === 0) {
    errors.weekdays = 'daysRequired';
  }
  if (form.timing === 'EXACT' && !TIME_PATTERN.test(form.time)) errors.time = 'timeMissing';
  if (!isValidTimer(form.timerMinutes)) errors.timerMinutes = 'timerInvalid';
  if (form.steps.some((step) => !step.text.trim())) errors.steps = 'stepRequired';
  if (form.choice === 'GROUP' && !options.groupLocked) {
    if (!form.groupTitle.trim()) errors.groupTitle = 'groupTitleRequired';
    const others = form.groupMemberIds.length;
    if (others < GROUP_MIN_OTHERS || others > GROUP_MAX_OTHERS) {
      errors.groupMemberIds = 'groupMembersRequired';
    }
  }
  return errors;
}

/** The group a task asks to form, or undefined when there is nothing to create. */
export function toGroupRequest(
  form: TaskFormValues,
  options: ValidationOptions = {},
): { title: string; taskIds: string[] } | undefined {
  if (form.choice !== 'GROUP' || options.groupLocked) return undefined;
  return { title: form.groupTitle.trim(), taskIds: [...form.groupMemberIds] };
}

export function toTaskInput(form: TaskFormValues): { input: TaskInput; childIds: string[] } {
  const exact = form.timing === 'EXACT';
  const input: TaskInput = {
    categoryId: form.categoryId,
    title: form.title.trim(),
    icon: form.icon,
    recurrence: toRecurrence(form),
    period: exact ? periodFromTime(form.time) : (form.timing as Period),
    scheduledTime: exact ? form.time : undefined,
    timerMinutes: form.timerMinutes ? Number(form.timerMinutes) : undefined,
    confirmationLevel: form.confirmationLevel,
    points: pointsFrom(form.points),
    freeOrder: form.choice === 'FREE_ORDER' || (form.choice === 'GROUP' && form.freeOrderSaved),
    steps: form.steps.map((step, index) => ({
      id: step.id,
      position: index + 1,
      text: step.text.trim(),
      ...(step.image === undefined ? {} : { image: step.image }),
    })),
    supportLevel: form.supportLevel,
  };
  return { input, childIds: [...form.childIds] };
}

function toRecurrence(form: TaskFormValues): Recurrence {
  switch (form.recurrenceType) {
    case 'ONCE':
      return { type: 'ONCE', date: requireIsoDate(form.date) };
    case 'WEEKDAYS':
      return { type: 'WEEKDAYS', days: [...form.weekdays].sort((a, b) => a - b) };
    case 'WEEKLY':
      return { type: 'WEEKLY', weekday: form.weekday };
    case 'DAILY':
      return { type: 'DAILY' };
  }
}

function pointsFrom(value: number): Points {
  const result = createPoints(value);
  if (!result.success) throw new Error('The points were validated before saving');
  return result.data;
}

function periodFromTime(time: string): Period {
  const result = periodForTime(time);
  if (!result.success) throw new Error('The exact time was validated before saving');
  return result.data;
}

/** Shows a stored `AAAA-MM-DD` date the way the guardian types it. */
export function formatBrDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

/** The stored `AAAA-MM-DD` for a typed `dd/mm/aaaa`, or undefined when it is not a real date. */
export function parseBrDate(text: string): string | undefined {
  const match = BR_DATE_PATTERN.exec(text.trim());
  if (!match) return undefined;
  const [, day, month, year] = match;
  const iso = `${year}-${month}-${day}`;
  const date = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso) ? iso : undefined;
}

/** Local calendar day as `AAAA-MM-DD`, the day a one-off task can start from. */
export function todayIso(now: Date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function requireIsoDate(text: string): string {
  const date = parseBrDate(text);
  if (!date) throw new Error('The date was validated before saving');
  return date;
}

function isValidTimer(value: string) {
  if (value === '') return true;
  if (!/^\d+$/.test(value)) return false;
  const minutes = Number(value);
  return minutes >= 1 && minutes <= TIMER_MAX_MINUTES;
}
