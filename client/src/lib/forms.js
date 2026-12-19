import { z } from 'zod';

// Client-side copies of the server's rules, for instant feedback. The server still validates;
// its field errors are shown the same way (see ApiError.fieldErrors).

const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email'));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password'),
});

export const signupSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(80, 'Keep it under 80 characters'),
  email,
  password: z.string().min(8, 'Use at least 8 characters').max(72, 'Keep it under 72 characters'),
});

export const botNameSchema = z
  .string()
  .trim()
  .min(1, 'Give the bot a name')
  .max(60, 'Keep it under 60 characters');

/** Runs a zod schema over form values → `{ data }` or `{ errors: { field: message } }`. */
export function validateForm(schema, values) {
  const result = schema.safeParse(values);
  if (result.success) return { data: result.data, errors: {} };
  const errors = {};
  for (const issue of result.error.issues) {
    const field = String(issue.path[0] ?? 'form');
    errors[field] ??= issue.message;
  }
  return { data: null, errors };
}

export function formValues(formElement) {
  return Object.fromEntries(new FormData(formElement));
}
