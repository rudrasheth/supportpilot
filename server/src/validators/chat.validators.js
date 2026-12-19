import { z } from 'zod';
import { HISTORY_LIMIT, MAX_QUESTION_LENGTH, MESSAGE_ROLES } from '../constants/chat.constants.js';

export const questionSchema = z
  .string()
  .trim()
  .min(1, 'is required')
  .max(MAX_QUESTION_LENGTH, `must be at most ${MAX_QUESTION_LENGTH} characters`);

const historyMessageSchema = z.object({
  role: z.enum(MESSAGE_ROLES),
  content: z.string().max(4000),
});

// The playground keeps its conversation in the browser and sends recent turns with each question.
export const playgroundChatSchema = z.object({
  question: questionSchema,
  history: z.array(historyMessageSchema).max(HISTORY_LIMIT).default([]),
});
