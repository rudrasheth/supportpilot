import mongoose from 'mongoose';
import {
  ACCENT_COLORS,
  DEFAULT_ACCENT_COLOR,
  DEFAULT_CONFIDENCE_THRESHOLD,
  DEFAULT_GREETING,
} from '../constants/bot.constants.js';
import { generateSiteKey } from '../utils/siteKey.js';
import { toJSONPlugin } from './plugins/toJSON.js';

const botSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    greeting: { type: String, trim: true, maxlength: 280, default: DEFAULT_GREETING },
    // Unique index: the widget looks bots up by siteKey on every request, and keys must never
    // collide between bots.
    siteKey: { type: String, required: true, unique: true, default: generateSiteKey },
    // Bare hostnames (e.g. "shop.example.com") the widget may be embedded on.
    allowedDomains: { type: [String], default: [] },
    confidenceThreshold: { type: Number, min: 0, max: 1, default: DEFAULT_CONFIDENCE_THRESHOLD },
    accentColor: { type: String, enum: ACCENT_COLORS, default: DEFAULT_ACCENT_COLOR },
  },
  { timestamps: true },
);

// The bots list is "my bots, newest first": this one index serves both the filter and the sort.
botSchema.index({ owner: 1, createdAt: -1 });

botSchema.plugin(toJSONPlugin);

export const Bot = mongoose.model('Bot', botSchema);
