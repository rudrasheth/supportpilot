import mongoose from 'mongoose';
import {
  DOCUMENT_STATUSES,
  MAX_TITLE_LENGTH,
  SOURCE_TYPES,
} from '../constants/document.constants.js';
import { toJSONPlugin } from './plugins/toJSON.js';

const documentSchema = new mongoose.Schema(
  {
    bot: { type: mongoose.Schema.Types.ObjectId, ref: 'Bot', required: true },
    title: { type: String, required: true, trim: true, maxlength: MAX_TITLE_LENGTH },
    sourceType: { type: String, enum: SOURCE_TYPES, required: true },
    charCount: { type: Number, default: 0 },
    chunkCount: { type: Number, default: 0 },
    // processing → ready | failed. Ingestion runs after the upload responds, so the dashboard polls this.
    status: { type: String, enum: DOCUMENT_STATUSES, default: 'processing' },
    error: { type: String, maxlength: 500 },
  },
  { timestamps: true },
);

// Serves the knowledge list: one bot's documents, newest first.
documentSchema.index({ bot: 1, createdAt: -1 });

documentSchema.plugin(toJSONPlugin);

export const Document = mongoose.model('Document', documentSchema);
