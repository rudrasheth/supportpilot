import mongoose from 'mongoose';
import { toJSONPlugin } from './plugins/toJSON.js';

const chunkSchema = new mongoose.Schema(
  {
    bot: { type: mongoose.Schema.Types.ObjectId, ref: 'Bot', required: true },
    document: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
    text: { type: String, required: true },
    // EMBEDDING_DIM numbers. Searched by the Atlas Vector Search index (path "embedding", filter
    // "bot"); private because it is large and meaningless to API clients.
    embedding: { type: [Number], required: true, private: true },
    // Order within the document, so neighbouring chunks can be told apart in citations.
    position: { type: Number, required: true },
    // ~4 characters per token; enough to budget prompt size without a tokenizer.
    tokenEstimate: { type: Number, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// Deleting a document deletes its chunks by this field.
chunkSchema.index({ document: 1 });
// The local (in-memory cosine) retriever loads one bot's chunks.
chunkSchema.index({ bot: 1 });

chunkSchema.plugin(toJSONPlugin);

export const Chunk = mongoose.model('Chunk', chunkSchema);
