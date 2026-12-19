import {
  findConversation,
  getRecentHistory,
  prepareAnswer,
  recordExchange,
  startConversation,
} from '../services/chat.service.js';
import { submitFeedback } from '../services/feedback.service.js';
import { createHandoff } from '../services/handoff.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { abortOnDisconnect } from '../utils/sse.js';
import { streamAnswer } from './streamAnswer.js';

// req.bot is set by loadWidgetBot (siteKey + allowed Origin).

/** Only what the widget needs to render; nothing about the owner or settings. */
export function getWidgetConfig(req, res) {
  const { name, greeting, accentColor } = req.bot;
  res.json({ bot: { name, greeting, accentColor } });
}

export const widgetChat = asyncHandler(async (req, res) => {
  const { visitorId, conversationId, question } = req.validated.body;
  const { bot } = req;
  const startedAt = Date.now();
  const signal = abortOnDisconnect(res);

  const existing = await findConversation({ bot, visitorId, conversationId });
  const history = await getRecentHistory(existing);
  const prepared = await prepareAnswer({ bot, question, history, signal });
  // Created only once there is an answer to stream, so failed requests leave no empty chats.
  const conversation =
    existing ?? (await startConversation({ bot, visitorId, origin: req.get('Origin') }));

  await streamAnswer(res, {
    prepared,
    signal,
    meta: { conversationId: conversation.id },
    onComplete: async (answer) => {
      const latencyMs = Date.now() - startedAt;
      const message = await recordExchange({
        bot,
        conversation,
        question,
        answer,
        prepared,
        latencyMs,
      });
      return { messageId: message.id };
    },
  });
});

export const widgetFeedback = asyncHandler(async (req, res) => {
  const { messageId, rating, comment } = req.validated.body;
  const feedback = await submitFeedback({ bot: req.bot, messageId, rating, comment });
  res.json({ feedback: { id: feedback.id, rating: feedback.rating } });
});

export const widgetHandoff = asyncHandler(async (req, res) => {
  const { conversationId, email, message } = req.validated.body;
  const handoff = await createHandoff({ bot: req.bot, conversationId, email, message });
  res.status(201).json({ handoff: { id: handoff.id, status: handoff.status } });
});
