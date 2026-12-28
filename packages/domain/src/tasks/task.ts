import { z } from 'zod';
import { DomainError, fail, ok, pointsSchema, supportLevels, type Result } from '../shared';
import { periods } from './period';
import { recurrenceSchema } from './recurrence';

export const confirmationLevels = ['TRUST', 'GUARDIAN', 'EVIDENCE'] as const;
export type ConfirmationLevel = (typeof confirmationLevels)[number];

export const taskStepSchema = z.object({
  id: z.uuid(),
  position: z.number().int().positive(),
  text: z.string().trim().min(1),
  image: z.string().optional(),
});

const taskShape = z.object({
  id: z.uuid(),
  familyId: z.uuid(),
  categoryId: z.uuid(),
  choiceGroupId: z.uuid().optional(),
  schoolEventId: z.uuid().optional(),
  title: z.string().trim().min(1).max(80),
  icon: z.string().min(1),
  steps: z.array(taskStepSchema).optional(),
  recurrence: recurrenceSchema,
  period: z.enum(periods).optional(),
  scheduledTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .optional(),
  timerMinutes: z.number().int().positive().max(240).optional(),
  confirmationLevel: z.enum(confirmationLevels),
  points: pointsSchema,
  freeOrder: z.boolean(),
  archived: z.boolean(),
  supportLevel: z.enum(supportLevels).default('FULL'),
});

export const taskSchema = taskShape
  .refine((task) => task.period !== undefined || task.scheduledTime !== undefined, {
    message: 'A task requires a period or a scheduled time',
    path: ['period'],
  })
  .refine(
    (task) =>
      !task.steps ||
      task.steps
        .map((step) => step.position)
        .sort((a, b) => a - b)
        .every((position, index) => position === index + 1),
    { message: 'Step positions must be sequential starting at 1', path: ['steps'] },
  );

export const taskChangesSchema = taskShape
  .omit({ id: true, familyId: true, archived: true })
  // Without its default, so that a change set that omits the level does not reset it.
  .extend({ supportLevel: z.enum(supportLevels) })
  .partial();

export type TaskStep = z.infer<typeof taskStepSchema>;
export type Task = z.infer<typeof taskSchema>;
export type TaskChanges = z.infer<typeof taskChangesSchema>;

export function createTask(input: unknown): Result<Task, DomainError> {
  const parsed = taskSchema.safeParse(input);
  return parsed.success
    ? ok(parsed.data)
    : fail(new DomainError('INVALID_TASK', 'Task data is invalid', parsed.error.issues));
}

export function updateTask(task: Task, changes: unknown): Result<Task, DomainError> {
  const parsed = taskChangesSchema.safeParse(changes);
  if (!parsed.success) {
    return fail(new DomainError('INVALID_TASK', 'Task data is invalid', parsed.error.issues));
  }
  return createTask({ ...task, ...parsed.data });
}

export function archiveTask(task: Task): Task {
  return { ...task, archived: true };
}

export function stepCountOf(task: Pick<Task, 'steps'>): number {
  return task.steps?.length ?? 0;
}
