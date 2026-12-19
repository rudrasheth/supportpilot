import { Router } from 'express';
import { getStats } from '../controllers/analytics.controller.js';
import {
  getConversation,
  listBotFeedback,
  listConversations,
  listHandoffRequests,
  listUnanswered,
  updateHandoff,
  updateUnanswered,
} from '../controllers/inbox.controller.js';
import { validate } from '../middleware/validate.js';
import {
  conversationParams,
  feedbackQuery,
  handoffParams,
  handoffQuery,
  paginationQuery,
  statsQuery,
  unansweredParams,
  unansweredQuery,
  updateHandoffSchema,
  updateUnansweredSchema,
} from '../validators/inbox.validators.js';

// Mounted at /api/bots/:botId after requireAuth + loadOwnedBot.
export const inboxRouter = Router({ mergeParams: true });

inboxRouter.get('/stats', validate({ query: statsQuery }), getStats);

inboxRouter.get('/conversations', validate({ query: paginationQuery }), listConversations);
inboxRouter.get(
  '/conversations/:conversationId',
  validate({ params: conversationParams }),
  getConversation,
);

inboxRouter.get('/unanswered', validate({ query: unansweredQuery }), listUnanswered);
inboxRouter.patch(
  '/unanswered/:questionId',
  validate({ params: unansweredParams, body: updateUnansweredSchema }),
  updateUnanswered,
);

inboxRouter.get('/handoffs', validate({ query: handoffQuery }), listHandoffRequests);
inboxRouter.patch(
  '/handoffs/:handoffId',
  validate({ params: handoffParams, body: updateHandoffSchema }),
  updateHandoff,
);

inboxRouter.get('/feedback', validate({ query: feedbackQuery }), listBotFeedback);
