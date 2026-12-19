import mongoose from 'mongoose';
import { MESSAGE_ROLES } from '../constants/chat.constants.js';
import { toJSONPlugin } from './plugins/toJSON.js';

const sourceSchema = new mongoose.Schema(
  {
    chunk: { type: mongoose.Schema.Types.ObjectId, ref: 'Chunk' },
    // Copied in, so citations still read correctly after the document is deleted.
    documentTitle: String,
    score: Number,
  },
  { _id: false },
);

const messageSchema = new mongoose.Schema(
  {
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true },
    // Copied from the conversation so analytics can query one bot's messages directly instead of
    // first collecting all its conversation ids.
    bot: { type: mongoose.Schema.Types.ObjectId, ref: 'Bot', required: true },
    role: { type: String, enum: MESSAGE_ROLES, required: true },
    content: { type: String, required: true },
    sources: { type: [sourceSchema], default: undefined },
    // Assistant messages only: false means the bot fell back to "I don't know".
    answered: Boolean,
    latencyMs: Number,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// A conversation's transcript, in order.
messageSchema.index({ conversation: 1, createdAt: 1 });
// Analytics: one bot's answers (role: 'assistant') within a date range.
messageSchema.index({ bot: 1, role: 1, createdAt: -1 });

messageSchema.plugin(toJSONPlugin);

export const Message = mongoose.model('Message', messageSchema);
