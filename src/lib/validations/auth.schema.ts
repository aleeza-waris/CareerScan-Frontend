import { z } from 'zod';

const emailSchema = z.string()
  .email('Enter a valid email address.');

const registrationNameSchema = z.preprocess(
  (name) => name === '' ? undefined : name,
  z.string()
    .trim()
    .min(1, 'Name is required.')
    .max(120, 'Name cannot exceed 120 characters.')
    .optional(),
);

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.'),
});

export const registerSchema = z.object({
  email: emailSchema,
  password: z.string().min(8, 'Password must be at least 8 characters.'),
  name: registrationNameSchema,
});

export const authFormSchema = z.discriminatedUnion('mode', [
  loginSchema.extend({
    mode: z.literal('login'),
    name: z.string().optional(),
  }),
  registerSchema.extend({
    mode: z.literal('register'),
  }),
]);

export type AuthFormInput = z.input<typeof authFormSchema>;
export type AuthFormValues = z.output<typeof authFormSchema>;
