import mongoose from 'mongoose';
import { toJSONPlugin } from './plugins/toJSON.js';

const conversationSchema = new mongoose.Schema({
  bot: { type: mongoose.Schema.Types.ObjectId, ref: 'Bot', required: true },
  // Random id the widget keeps in the visitor's localStorage; not personal data.
  visitorId: { type: String, required: true, maxlength: 64 },
  // The page origin the chat came from, so the owner can see which site a conversation is on.
  origin: { type: String, maxlength: 255 },
  startedAt: { type: Date, default: Date.now },
  lastMessageAt: { type: Date, default: Date.now },
  messageCount: { type: Number, default: 0 },
});

// Inbox list: a bot's conversations, most recently active first.
conversationSchema.index({ bot: 1, lastMessageAt: -1 });
// Analytics: conversations started within a date range.
conversationSchema.index({ bot: 1, startedAt: -1 });
// Lets a returning visitor's widget resume its conversation.
conversationSchema.index({ bot: 1, visitorId: 1 });

conversationSchema.plugin(toJSONPlugin);

export const Conversation = mongoose.model('Conversation', conversationSchema);
