import mongoose from 'mongoose';
import { HANDOFF_STATUSES, MAX_HANDOFF_MESSAGE_LENGTH } from '../constants/chat.constants.js';
import { toJSONPlugin } from './plugins/toJSON.js';

const handoffSchema = new mongoose.Schema(
  {
    bot: { type: mongoose.Schema.Types.ObjectId, ref: 'Bot', required: true },
    // Optional: a visitor can ask for a human before chatting.
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation' },
    email: { type: String, required: true, lowercase: true, trim: true },
    message: { type: String, required: true, maxlength: MAX_HANDOFF_MESSAGE_LENGTH },
    status: { type: String, enum: HANDOFF_STATUSES, default: 'new' },
  },
  { timestamps: true },
);

// Inbox: a bot's new (or contacted) requests, newest first.
handoffSchema.index({ bot: 1, status: 1, createdAt: -1 });

handoffSchema.plugin(toJSONPlugin);

export const Handoff = mongoose.model('Handoff', handoffSchema);
