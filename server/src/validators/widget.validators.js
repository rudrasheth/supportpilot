import { z } from 'zod';
import { FEEDBACK_RATINGS, MAX_HANDOFF_MESSAGE_LENGTH } from '../constants/chat.constants.js';
import { questionSchema } from './chat.validators.js';
import { objectIdSchema } from './common.validators.js';

const SITE_KEY_PATTERN = /^sp_[A-Za-z0-9_-]{32}$/;
// Random id the widget generates and keeps in localStorage.
const VISITOR_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

export const siteKeySchema = z.string().regex(SITE_KEY_PATTERN, 'is not a valid site key');
const visitorIdSchema = z.string().regex(VISITOR_ID_PATTERN, 'is not a valid visitor id');

export const widgetConfigParams = z.object({ siteKey: siteKeySchema });

export const widgetChatSchema = z.object({
  siteKey: siteKeySchema,
  visitorId: visitorIdSchema,
  conversationId: objectIdSchema.optional(),
  question: questionSchema,
});

export const widgetFeedbackSchema = z.object({
  siteKey: siteKeySchema,
  messageId: objectIdSchema,
  rating: z.enum(FEEDBACK_RATINGS),
  comment: z.string().trim().max(500).optional(),
});

export const widgetHandoffSchema = z.object({
  siteKey: siteKeySchema,
  conversationId: objectIdSchema.optional(),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email('must be a valid email')),
  message: z
    .string()
    .trim()
    .min(1, 'is required')
    .max(MAX_HANDOFF_MESSAGE_LENGTH, `must be at most ${MAX_HANDOFF_MESSAGE_LENGTH} characters`),
});
