import { z } from 'zod';

function isRecord(value: unknown): value is Record<PropertyKey, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function profileEntrySchema(markerKey: string, markerToken: symbol) {
  return z.unknown().superRefine((entry, context) => {
    if (!isRecord(entry) || entry[markerKey] !== markerToken) return;

    const startDate = entry.startDate;
    const endDate = entry.endDate;

    // Legacy Mixed[] entries keep their original values and are not subjected to new-row rules.
    for (const key of [
      'institution', 'degree', 'fieldOfStudy', 'company', 'jobTitle',
      'employmentType', 'location', 'description', 'startDate', 'endDate',
    ] as const) {
      if (!Object.hasOwn(entry, key)) continue;
      const value = entry[key];
      if (typeof value !== 'string') {
        context.addIssue({
          code: 'custom',
          path: [key],
          message: 'Enter text for this field.',
        });
      } else if ((key === 'startDate' || key === 'endDate') && value !== '' && !isValidDate(value)) {
        context.addIssue({
          code: 'custom',
          path: [key],
          message: 'Enter a valid date.',
        });
      }
    }

    if (
      typeof startDate === 'string' &&
      typeof endDate === 'string' &&
      isValidDate(startDate) &&
      isValidDate(endDate) &&
      endDate < startDate
    ) {
      context.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: 'End date must be on or after the start date.',
      });
    }

    for (const key of ['currentlyStudying', 'currentlyWorking'] as const) {
      if (Object.hasOwn(entry, key) && typeof entry[key] !== 'boolean') {
        context.addIssue({
          code: 'custom',
          path: [key],
          message: 'Choose yes or no.',
        });
      }
    }
  });
}

export function createProfileSchema(markerKey: string, markerToken: symbol) {
  return z.object({
    name: z.string().trim().min(1, 'Enter your name.'),
    skills: z.array(z.string().trim().min(1, 'Skill cannot be empty.')).superRefine((skills, context) => {
      const seen = new Set<string>();
      skills.forEach((skill, index) => {
        const normalizedSkill = skill.toLocaleLowerCase();
        if (seen.has(normalizedSkill)) {
          context.addIssue({
            code: 'custom',
            path: [index],
            message: 'Skills must not contain duplicates.',
          });
        }
        seen.add(normalizedSkill);
      });
    }),
    education: z.array(profileEntrySchema(markerKey, markerToken)),
    experience: z.array(profileEntrySchema(markerKey, markerToken)),
  });
}

export type ProfileFormValues = z.infer<ReturnType<typeof createProfileSchema>>;
