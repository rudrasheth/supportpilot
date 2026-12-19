import { z } from 'zod';

// Normalised here as well as in the model, so lookups ("Ana@Shop.com" vs "ana@shop.com") match.
const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email('must be a valid email'));

// bcrypt only reads the first 72 bytes, so two longer passwords sharing that prefix would match.
// Limiting by bytes (not characters) also covers multi-byte characters.
const BCRYPT_MAX_BYTES = 72;

function passwordSchema(minLength, minMessage) {
  return z
    .string()
    .min(minLength, minMessage)
    .refine((password) => Buffer.byteLength(password) <= BCRYPT_MAX_BYTES, {
      message: `must be at most ${BCRYPT_MAX_BYTES} bytes`,
    });
}

export const signupSchema = z.object({
  name: z.string().trim().min(1, 'is required').max(80, 'must be at most 80 characters'),
  email: emailSchema,
  password: passwordSchema(8, 'must be at least 8 characters'),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema(1, 'is required'),
});
