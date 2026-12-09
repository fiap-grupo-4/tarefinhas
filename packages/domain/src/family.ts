import { z } from 'zod';

export const familySchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1),
  guardianPinHash: z.string().min(1),
});

export type Family = z.infer<typeof familySchema>;
