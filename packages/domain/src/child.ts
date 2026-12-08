import { z } from 'zod';

export const childSchema = z.object({
  id: z.uuid(),
  familyId: z.uuid(),
  nickname: z.string().trim().min(1),
  avatar: z.string().min(1),
  schoolStage: z.string().min(1),
  archived: z.boolean(),
});

export type Child = z.infer<typeof childSchema>;
