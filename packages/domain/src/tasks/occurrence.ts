import { z } from 'zod';
import { pointsSchema } from '../shared';

export const occurrenceStatuses = [
  'PENDING',
  'IN_PROGRESS',
  'SUBMITTED',
  'APPROVED',
  'RETURNED',
  'NOT_DONE',
] as const;
export type OccurrenceStatus = (typeof occurrenceStatuses)[number];

export const openOccurrenceStatuses = ['PENDING', 'IN_PROGRESS', 'RETURNED'] as const;

export const occurrenceSchema = z.object({
  id: z.uuid(),
  taskId: z.uuid(),
  childId: z.uuid(),
  day: z.iso.date(),
  status: z.enum(occurrenceStatuses),
  position: z.number().int().nonnegative(),
  currentStep: z.number().int().nonnegative(),
  evidencePath: z.string().optional(),
  pointsSnapshot: pointsSchema,
  titleSnapshot: z.string().min(1),
});

export type Occurrence = z.infer<typeof occurrenceSchema>;

export function isOpenOccurrence(status: OccurrenceStatus): boolean {
  return (openOccurrenceStatuses as readonly OccurrenceStatus[]).includes(status);
}
