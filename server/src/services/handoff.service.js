import { Conversation } from '../models/Conversation.js';
import { Handoff } from '../models/Handoff.js';
import { ApiError } from '../utils/ApiError.js';

/** A visitor asking for a human. A conversation id, if given, must belong to this bot. */
export async function createHandoff({ bot, conversationId, email, message }) {
  if (conversationId && !(await Conversation.exists({ _id: conversationId, bot: bot._id }))) {
    throw ApiError.notFound('Conversation not found');
  }
  return Handoff.create({ bot: bot._id, conversation: conversationId, email, message });
}

export function listHandoffs(botId, { status } = {}) {
  return Handoff.find({ bot: botId, ...(status && { status }) })
    .sort({ createdAt: -1 })
    .limit(200);
}

export async function updateHandoffStatus(botId, handoffId, status) {
  const handoff = await Handoff.findOneAndUpdate(
    { _id: handoffId, bot: botId },
    { status },
    { returnDocument: 'after' },
  );
  if (!handoff) throw ApiError.notFound('Handoff not found');
  return handoff;
}
