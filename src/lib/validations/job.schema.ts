import { z } from 'zod';

export const jobSchema = z.object({
  cvVersionId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Choose a valid CV.'),
  jobTitle: z.string().trim().min(1, 'Enter a job title.'),
  company: z.preprocess(
    (company) => company === '' ? undefined : company,
    z.string().trim().min(1, 'Company cannot be empty.').optional(),
  ),
  jobDescription: z.string()
    .trim()
    .min(1, 'Enter the job description.')
    .max(50000, 'Job description cannot exceed 50,000 characters.')
    .refine((description) => description.split(/\s+/).filter(Boolean).length >= 50, 'Job description must contain at least 50 words.'),
});

export type JobFormValues = z.infer<typeof jobSchema>;
export type JobFormInput = z.input<typeof jobSchema>;
