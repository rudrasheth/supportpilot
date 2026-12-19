import mongoose from 'mongoose';
import { FEEDBACK_RATINGS } from '../constants/chat.constants.js';
import { toJSONPlugin } from './plugins/toJSON.js';

const feedbackSchema = new mongoose.Schema(
  {
    // Unique: one rating per answer; rating again replaces the earlier one.
    message: { type: mongoose.Schema.Types.ObjectId, ref: 'Message', required: true, unique: true },
    bot: { type: mongoose.Schema.Types.ObjectId, ref: 'Bot', required: true },
    rating: { type: String, enum: FEEDBACK_RATINGS, required: true },
    comment: { type: String, maxlength: 500 },
  },
  { timestamps: true },
);

// Feedback list on the dashboard: one bot's ratings, newest first.
feedbackSchema.index({ bot: 1, createdAt: -1 });

feedbackSchema.plugin(toJSONPlugin);

export const Feedback = mongoose.model('Feedback', feedbackSchema);
