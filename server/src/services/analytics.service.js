import mongoose from 'mongoose';
import { Conversation } from '../models/Conversation.js';
import { Feedback } from '../models/Feedback.js';
import { Handoff } from '../models/Handoff.js';
import { Message } from '../models/Message.js';
import { UnansweredQuestion } from '../models/UnansweredQuestion.js';

export const STATS_RANGES = { '7d': 7, '30d': 30 };
const DAY_MS = 24 * 60 * 60 * 1000;
const TOP_UNANSWERED = 5;

// Days are bucketed in UTC on the server; the dashboard labels them as dates, not times.
const dayOf = (field) => ({ $dateToString: { format: '%Y-%m-%d', date: field } });

/** Midnight UTC `days - 1` days before `now`, so the window includes today. */
export function rangeStart(days, now = new Date()) {
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return new Date(todayUtc - (days - 1) * DAY_MS);
}

/** Every day in the window as 'YYYY-MM-DD', oldest first. */
export function dayKeys(since, days) {
  return Array.from({ length: days }, (_, i) =>
    new Date(since.getTime() + i * DAY_MS).toISOString().slice(0, 10),
  );
}

/**
 * One row per day, including days with no activity (a chart that skips empty days lies about
 * the trend). Pure, so it's unit-tested.
 */
export function buildDailySeries(keys, conversationRows, answerRows) {
  const conversations = new Map(conversationRows.map((row) => [row._id, row.count]));
  const answers = new Map();
  for (const row of answerRows) {
    const day = answers.get(row._id.day) ?? { answered: 0, unanswered: 0 };
    day[row._id.answered ? 'answered' : 'unanswered'] += row.count;
    answers.set(row._id.day, day);
  }
  return keys.map((date) => ({
    date,
    conversations: conversations.get(date) ?? 0,
    answered: answers.get(date)?.answered ?? 0,
    unanswered: answers.get(date)?.unanswered ?? 0,
  }));
}

const ratio = (part, whole) => (whole > 0 ? part / whole : null);

/** Headline figures for the window; rates are null (not 0) when there's nothing to divide. */
export function summarise({ daily, answerRows, feedbackRows, handoffs, openUnanswered }) {
  const answered = daily.reduce((sum, day) => sum + day.answered, 0);
  const unanswered = daily.reduce((sum, day) => sum + day.unanswered, 0);
  const answeredRows = answerRows.filter((row) => row._id.answered);
  const latencySum = answeredRows.reduce((sum, row) => sum + (row.latencySum ?? 0), 0);
  const ratings = Object.fromEntries(feedbackRows.map((row) => [row._id, row.count]));
  const up = ratings.up ?? 0;
  const down = ratings.down ?? 0;

  return {
    conversations: daily.reduce((sum, day) => sum + day.conversations, 0),
    questions: answered + unanswered,
    answered,
    unanswered,
    answerRate: ratio(answered, answered + unanswered),
    avgLatencyMs: answered > 0 ? Math.round(latencySum / answered) : null,
    ratings: { up, down, helpfulRate: ratio(up, up + down) },
    handoffs,
    openUnanswered,
  };
}

/** Everything the Overview page shows for one bot over the last 7 or 30 days. */
export async function getBotStats(botId, range, now = new Date()) {
  const days = STATS_RANGES[range];
  const since = rangeStart(days, now);
  // Aggregation pipelines bypass Mongoose casting.
  const bot = new mongoose.Types.ObjectId(String(botId));

  const [conversationRows, answerRows, feedbackRows, handoffs, openUnanswered, topUnanswered] =
    await Promise.all([
      Conversation.aggregate([
        { $match: { bot, startedAt: { $gte: since } } },
        { $group: { _id: dayOf('$startedAt'), count: { $sum: 1 } } },
      ]),
      Message.aggregate([
        { $match: { bot, role: 'assistant', createdAt: { $gte: since } } },
        {
          $group: {
            _id: { day: dayOf('$createdAt'), answered: '$answered' },
            count: { $sum: 1 },
            latencySum: { $sum: '$latencyMs' },
          },
        },
      ]),
      Feedback.aggregate([
        { $match: { bot, createdAt: { $gte: since } } },
        { $group: { _id: '$rating', count: { $sum: 1 } } },
      ]),
      Handoff.countDocuments({ bot, createdAt: { $gte: since } }),
      UnansweredQuestion.countDocuments({ bot, status: 'open' }),
      UnansweredQuestion.find({ bot, status: 'open' })
        .sort({ occurrences: -1, lastAskedAt: -1 })
        .limit(TOP_UNANSWERED)
        .select('question occurrences lastAskedAt'),
    ]);

  const daily = buildDailySeries(dayKeys(since, days), conversationRows, answerRows);
  return {
    range,
    since,
    totals: summarise({ daily, answerRows, feedbackRows, handoffs, openUnanswered }),
    daily,
    topUnanswered,
  };
}
