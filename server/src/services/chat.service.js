import { FALLBACK_ANSWER, HISTORY_LIMIT, RETRIEVAL_LIMIT } from '../constants/chat.constants.js';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { UnansweredQuestion } from '../models/UnansweredQuestion.js';
import { normalizeQuestion } from '../utils/normalizeQuestion.js';
import { decideAnswer } from './answerDecision.js';
import { getLLMProvider } from './llm/provider.js';
import { buildPrompt } from './promptBuilder.js';
import { getRetriever } from './retrieval/index.js';

const SNIPPET_LENGTH = 300;
const DUPLICATE_KEY = 11000;

async function* single(text) {
  yield text;
}

/**
 * Waits for the model's first piece of text before handing the stream over. A vendor failure
 * therefore surfaces here, before any SSE headers are sent, and can still become a normal 502.
 */
async function primeStream(stream) {
  const iterator = stream[Symbol.asyncIterator]();
  const first = await iterator.next();
  return (async function* rest() {
    if (first.done) return;
    yield first.value;
    for (let next = await iterator.next(); !next.done; next = await iterator.next()) {
      yield next.value;
    }
  })();
}

/**
 * @typedef {object} PreparedAnswer
 * @property {boolean} answered false = below the confidence threshold, fallback text instead
 * @property {number} topScore best retrieval score (0–1)
 * @property {import('./retrieval/index.js').RetrievedChunk[]} sources cited as [1]… in this order
 * @property {AsyncIterable<string>} tokens the answer text, piece by piece
 */

/**
 * Retrieval + the answer decision + (if confident) the LLM call. Throws before any output on
 * embedding or LLM failure, so callers can still reply with a plain error.
 * @returns {Promise<PreparedAnswer>}
 */
export async function prepareAnswer({ bot, question, history = [], signal }) {
  const provider = getLLMProvider();
  const [queryVector] = await provider.embedTexts([question], { taskType: 'RETRIEVAL_QUERY' });
  const results = await getRetriever().retrieve({
    botId: bot._id,
    queryVector,
    limit: RETRIEVAL_LIMIT,
  });

  const { answerable, topScore } = decideAnswer(results, bot.confidenceThreshold);
  if (!answerable) {
    return { answered: false, topScore, sources: [], tokens: single(FALLBACK_ANSWER) };
  }

  const prompt = buildPrompt({ botName: bot.name, question, sources: results, history });
  const tokens = await primeStream(provider.streamChat({ ...prompt, signal }));
  return { answered: true, topScore, sources: results, tokens };
}

/** Sources as shown to the visitor: numbered like the [n] citations, with a quotable snippet. */
export function toPublicSources(sources) {
  return sources.map((source, index) => ({
    number: index + 1,
    documentTitle: source.documentTitle,
    snippet: source.text.slice(0, SNIPPET_LENGTH),
    score: Math.round(source.score * 1000) / 1000,
  }));
}

/**
 * The visitor's earlier conversation, if the widget sent its id and it really belongs to this bot
 * and visitor; otherwise null (a stale or foreign id simply starts a new conversation).
 */
export function findConversation({ bot, visitorId, conversationId }) {
  if (!conversationId) return null;
  return Conversation.findOne({ _id: conversationId, bot: bot._id, visitorId });
}

export function startConversation({ bot, visitorId, origin }) {
  return Conversation.create({ bot: bot._id, visitorId, origin });
}

/** The last few turns, oldest first, as prompt history. */
export async function getRecentHistory(conversation) {
  if (!conversation) return [];
  const recent = await Message.find({ conversation: conversation._id })
    .sort({ createdAt: -1, _id: -1 })
    .limit(HISTORY_LIMIT)
    .select('role content')
    .lean();
  return recent.reverse().map(({ role, content }) => ({ role, content }));
}

/**
 * One record per distinct question per bot. Asking again bumps the count and reopens it, so the
 * owner sees which gaps matter most. Two simultaneous first-askers can race on the unique index;
 * the loser retries and becomes an increment.
 */
export async function logUnansweredQuestion({ botId, question, topScore }) {
  const filter = { bot: botId, normalizedQuestion: normalizeQuestion(question) };
  const update = {
    $setOnInsert: { question },
    $set: { status: 'open', lastAskedAt: new Date(), bestScore: topScore },
    $inc: { occurrences: 1 },
  };
  try {
    await UnansweredQuestion.updateOne(filter, update, { upsert: true });
  } catch (error) {
    if (error.code !== DUPLICATE_KEY) throw error;
    await UnansweredQuestion.updateOne(filter, update);
  }
}

/** Saves the question and the reply, and logs the question if the bot couldn't answer it. */
export async function recordExchange({ bot, conversation, question, answer, prepared, latencyMs }) {
  const [, assistantMessage] = await Message.insertMany([
    { conversation: conversation._id, bot: bot._id, role: 'user', content: question },
    {
      conversation: conversation._id,
      bot: bot._id,
      role: 'assistant',
      content: answer,
      answered: prepared.answered,
      latencyMs,
      sources: prepared.sources.map((source) => ({
        chunk: source.chunkId,
        documentTitle: source.documentTitle,
        score: source.score,
      })),
    },
  ]);

  await Conversation.updateOne(
    { _id: conversation._id },
    { $set: { lastMessageAt: new Date() }, $inc: { messageCount: 2 } },
  );
  if (!prepared.answered) {
    await logUnansweredQuestion({ botId: bot._id, question, topScore: prepared.topScore });
  }
  return assistantMessage;
}
