import { z } from 'zod';
import {
  FEEDBACK_RATINGS,
  HANDOFF_STATUSES,
  UNANSWERED_STATUSES,
} from '../constants/chat.constants.js';
import { objectIdSchema } from './common.validators.js';

const MAX_FAQ_ANSWER_LENGTH = 4000;

export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const conversationParams = z.object({
  botId: objectIdSchema,
  conversationId: objectIdSchema,
});

export const unansweredQuery = z.object({ status: z.enum(UNANSWERED_STATUSES).optional() });
export const unansweredParams = z.object({ botId: objectIdSchema, questionId: objectIdSchema });

// `answer` = "add as FAQ" (and implies resolved); otherwise just a status change.
export const updateUnansweredSchema = z
  .object({
    status: z.enum(UNANSWERED_STATUSES).optional(),
    answer: z.string().trim().min(1).max(MAX_FAQ_ANSWER_LENGTH).optional(),
  })
  .refine((body) => body.status || body.answer, {
    message: 'Provide a status or an answer',
  });

export const handoffQuery = z.object({ status: z.enum(HANDOFF_STATUSES).optional() });
export const handoffParams = z.object({ botId: objectIdSchema, handoffId: objectIdSchema });
export const updateHandoffSchema = z.object({ status: z.enum(HANDOFF_STATUSES) });

export const feedbackQuery = z.object({ rating: z.enum(FEEDBACK_RATINGS).optional() });

export const statsQuery = z.object({ range: z.enum(['7d', '30d']).default('7d') });
