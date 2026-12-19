import mongoose from 'mongoose';
import { UNANSWERED_STATUSES } from '../constants/chat.constants.js';
import { toJSONPlugin } from './plugins/toJSON.js';

const unansweredQuestionSchema = new mongoose.Schema(
  {
    bot: { type: mongoose.Schema.Types.ObjectId, ref: 'Bot', required: true },
    // As first asked, for display.
    question: { type: String, required: true },
    // Lowercased, punctuation-free form used to spot repeats ("Parking?" == "parking").
    normalizedQuestion: { type: String, required: true },
    bestScore: Number,
    status: { type: String, enum: UNANSWERED_STATUSES, default: 'open' },
    occurrences: { type: Number, default: 1 },
    lastAskedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

// Unique per bot, so a repeat increments `occurrences` (atomic upsert) instead of duplicating.
unansweredQuestionSchema.index({ bot: 1, normalizedQuestion: 1 }, { unique: true });
// Inbox: a bot's open (or resolved) questions, most recently asked first.
unansweredQuestionSchema.index({ bot: 1, status: 1, lastAskedAt: -1 });

unansweredQuestionSchema.plugin(toJSONPlugin);

export const UnansweredQuestion = mongoose.model('UnansweredQuestion', unansweredQuestionSchema);
