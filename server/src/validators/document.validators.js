import { z } from 'zod';
import { MAX_PASTE_CHARS, MAX_TITLE_LENGTH } from '../constants/document.constants.js';
import { objectIdSchema } from './common.validators.js';

const titleSchema = z
  .string()
  .trim()
  .min(1, 'is required')
  .max(MAX_TITLE_LENGTH, `must be at most ${MAX_TITLE_LENGTH} characters`);

export const documentIdParams = z.object({ botId: objectIdSchema, docId: objectIdSchema });

// Multipart text fields; the file itself is checked by the upload middleware.
export const uploadDocumentSchema = z.object({ title: titleSchema.optional() });

export const pasteDocumentSchema = z.object({
  title: titleSchema,
  text: z
    .string()
    .trim()
    .min(1, 'is required')
    .max(MAX_PASTE_CHARS, `must be at most ${MAX_PASTE_CHARS} characters`),
});
