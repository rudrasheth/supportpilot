import { MAX_TITLE_LENGTH } from '../constants/document.constants.js';
import { Conversation } from '../models/Conversation.js';
import { Feedback } from '../models/Feedback.js';
import { Handoff } from '../models/Handoff.js';
import { Message } from '../models/Message.js';
import { UnansweredQuestion } from '../models/UnansweredQuestion.js';
import { ApiError } from '../utils/ApiError.js';
import { ingestDocument } from './ingestion.service.js';

// Every function takes a botId that loadOwnedBot has already checked belongs to the user, and
// scopes every query by it, so ids from another bot are simply "not found".

export async function listConversations(botId, { page, limit }) {
  const filter = { bot: botId };
  const [conversations, total] = await Promise.all([
    Conversation.find(filter)
      .sort({ lastMessageAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Conversation.countDocuments(filter),
  ]);
  return { conversations, page, limit, total, pages: Math.ceil(total / limit) };
}

/** The full transcript, with each answer's visitor rating attached. */
export async function getConversationTranscript(botId, conversationId) {
  const conversation = await Conversation.findOne({ _id: conversationId, bot: botId });
  if (!conversation) throw ApiError.notFound('Conversation not found');

  const messages = await Message.find({ conversation: conversation._id }).sort({
    createdAt: 1,
    _id: 1,
  });
  const ratings = await Feedback.find({ message: { $in: messages.map((m) => m._id) } }).select(
    'message rating',
  );
  const ratingByMessage = new Map(ratings.map((f) => [String(f.message), f.rating]));

  return {
    conversation,
    messages: messages.map((message) => ({
      ...message.toJSON(),
      rating: ratingByMessage.get(String(message._id)) ?? null,
    })),
  };
}

export function listUnanswered(botId, { status }) {
  return UnansweredQuestion.find({ bot: botId, ...(status && { status }) })
    .sort({ lastAskedAt: -1 })
    .limit(200);
}

/**
 * Either changes the status, or — with an `answer` — "adds it as an FAQ": the Q&A becomes a new
 * knowledge document (ingested like a paste) and the question is marked resolved, so the next
 * visitor asking it gets a real answer.
 */
export async function updateUnanswered(botId, questionId, { status, answer }) {
  const unanswered = await UnansweredQuestion.findOne({ _id: questionId, bot: botId });
  if (!unanswered) throw ApiError.notFound('Question not found');

  let document;
  if (answer) {
    document = await ingestDocument({
      botId,
      title: `FAQ: ${unanswered.question}`.slice(0, MAX_TITLE_LENGTH),
      sourceType: 'paste',
      buffer: Buffer.from(`Q: ${unanswered.question}\nA: ${answer}`, 'utf8'),
    });
  }
  unanswered.status = answer ? 'resolved' : status;
  await unanswered.save();
  return { question: unanswered, document };
}

/** Removes every conversation, message, rating, unanswered question and handoff of a bot. */
export async function deleteBotActivity(botId) {
  const conversationIds = await Conversation.find({ bot: botId }).distinct('_id');
  await Message.deleteMany({ conversation: { $in: conversationIds } });
  await Promise.all([
    Conversation.deleteMany({ bot: botId }),
    Feedback.deleteMany({ bot: botId }),
    UnansweredQuestion.deleteMany({ bot: botId }),
    Handoff.deleteMany({ bot: botId }),
  ]);
}
