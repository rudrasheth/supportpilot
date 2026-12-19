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

const nameSchema = z.string().trim().min(1, 'is required').max(80, 'must be at most 80 characters');
const newPasswordSchema = passwordSchema(8, 'must be at least 8 characters');

export const signupSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: newPasswordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema(1, 'is required'),
});

export const updateProfileSchema = z.object({ name: nameSchema });

export const changePasswordSchema = z.object({
  currentPassword: passwordSchema(1, 'is required'),
  newPassword: newPasswordSchema,
});

export const deleteAccountSchema = z.object({ password: passwordSchema(1, 'is required') });
