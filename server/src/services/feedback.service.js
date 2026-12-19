import { Conversation } from '../models/Conversation.js';
import { Feedback } from '../models/Feedback.js';
import { Message } from '../models/Message.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * A visitor's 👍/👎 on one answer. The message must be a bot answer in one of this bot's
 * conversations, so a siteKey can't be used to rate another bot's messages. Rating again replaces
 * the earlier rating.
 */
export async function submitFeedback({ bot, messageId, rating, comment }) {
  const message = await Message.findOne({ _id: messageId, role: 'assistant' }, 'conversation');
  const belongsToBot =
    message && (await Conversation.exists({ _id: message.conversation, bot: bot._id }));
  if (!belongsToBot) throw ApiError.notFound('Message not found');

  return Feedback.findOneAndUpdate(
    { message: messageId },
    { bot: bot._id, rating, comment },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  );
}

export function listFeedback(botId, { rating } = {}) {
  return Feedback.find({ bot: botId, ...(rating && { rating }) })
    .sort({ createdAt: -1 })
    .limit(200)
    .populate('message', 'content conversation createdAt');
}
