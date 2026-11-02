import { z } from 'zod';

export const manualCvSchema = z.object({
  title: z.string().trim().min(1, 'Enter a title.').max(200, 'Title cannot exceed 200 characters.'),
  content: z.string().trim().min(1, 'Enter your CV content.').max(50000, 'CV content cannot exceed 50,000 characters.'),
});

export const updateCvTextSchema = z.object({
  extractedText: z.string().trim().min(1, 'CV text is required.').max(50000, 'CV text cannot exceed 50,000 characters.'),
});

export type ManualCvFormValues = z.infer<typeof manualCvSchema>;
export type UpdateCvTextFormValues = z.infer<typeof updateCvTextSchema>;
