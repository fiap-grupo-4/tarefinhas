import { z } from 'zod';
import { DomainError } from './errors';
import { periods } from './period';
import { pointsSchema } from './points';
import { recurrenceSchema } from './recurrence';
import { fail, ok, type Result } from './result';

export const confirmationLevels = ['TRUST', 'GUARDIAN', 'EVIDENCE'] as const;
export type ConfirmationLevel = (typeof confirmationLevels)[number];

export const taskStepSchema = z.object({
  id: z.uuid(),
  position: z.number().int().positive(),
  text: z.string().trim().min(1),
  image: z.string().optional(),
});

export const taskSchema = z
  .object({
    id: z.uuid(),
    familyId: z.uuid(),
    categoryId: z.uuid(),
    choiceGroupId: z.uuid().optional(),
    title: z.string().trim().min(1),
    icon: z.string().min(1),
    steps: z.array(taskStepSchema).optional(),
    recurrence: recurrenceSchema,
    period: z.enum(periods).optional(),
    scheduledTime: z
      .string()
      .regex(/^\d{2}:\d{2}$/)
      .optional(),
    timerMinutes: z.number().int().positive().optional(),
    confirmationLevel: z.enum(confirmationLevels),
    points: pointsSchema,
    freeOrder: z.boolean(),
    archived: z.boolean(),
  })
  .refine((task) => task.period !== undefined || task.scheduledTime !== undefined, {
    message: 'A task requires a period or a scheduled time',
    path: ['period'],
  });

export type TaskStep = z.infer<typeof taskStepSchema>;
export type Task = z.infer<typeof taskSchema>;

export function createTask(input: unknown): Result<Task, DomainError> {
  const parsed = taskSchema.safeParse(input);
  return parsed.success
    ? ok(parsed.data)
    : fail(new DomainError('INVALID_TASK', 'Task data is invalid', parsed.error.issues));
}
