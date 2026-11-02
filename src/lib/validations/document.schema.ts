import { z } from 'zod';

export const coverLetterContentSchema = z.object({
  content: z.string().trim().min(1, 'Cover letter content is required.').max(10000, 'Cover letters cannot exceed 10,000 characters.'),
});

export const tailoredCvGenerationSchema = z.object({
  cvVersionId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Choose a valid original CV.'),
  jobApplicationId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Choose a saved job for the selected CV.'),
});

export const coverLetterGenerationSchema = z.object({
  jobApplicationId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Choose a saved job.'),
});

export const tailoredCvContentSchema = z.object({
  content: z.custom<import('@/lib/types').TiptapDocument>(
    (value) => {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
      const document = value as { type?: unknown; content?: unknown };
      return document.type === 'doc'
        && Array.isArray(document.content)
        && JSON.stringify(value).length <= 100000;
    },
    'The document is invalid or exceeds the 100,000 character limit.',
  ),
});
