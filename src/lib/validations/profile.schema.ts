import { z } from 'zod';

export const profileSchema = z.object({
  name: z.preprocess(
    (name) => name === '' ? undefined : name,
    z.string().min(1, 'Name is required.').optional(),
  ),
  skills: z.array(z.string().min(1, 'Skill cannot be empty.')).optional(),
  education: z.array(z.any()).optional(),
  experience: z.array(z.any()).optional(),
});

export type ProfileFormInput = z.input<typeof profileSchema>;
export type ProfileFormValues = z.infer<typeof profileSchema>;
