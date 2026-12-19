import mongoose from 'mongoose';
import { env } from '../../config/env.js';
import { Chunk } from '../../models/Chunk.js';

// How many nearest neighbours Atlas considers before returning the top `limit`. Higher is more
// accurate and slower; ~20x the limit is MongoDB's suggested starting point.
const NUM_CANDIDATES = 100;

/**
 * Atlas Vector Search over the "embedding" field, pre-filtered to one bot (the index declares "bot"
 * as a filter field; see docs/atlas-vector-index.json).
 * @type {import('./index.js').Retriever['retrieve']}
 */
export async function retrieveFromAtlas({ botId, queryVector, limit }) {
  const results = await Chunk.aggregate([
    {
      $vectorSearch: {
        index: env.VECTOR_INDEX_NAME,
        path: 'embedding',
        queryVector,
        numCandidates: NUM_CANDIDATES,
        limit,
        // Aggregation pipelines skip Mongoose casting, so the id must already be an ObjectId.
        filter: { bot: new mongoose.Types.ObjectId(String(botId)) },
      },
    },
    { $project: { text: 1, document: 1, score: { $meta: 'vectorSearchScore' } } },
    {
      $lookup: {
        from: 'documents',
        localField: 'document',
        foreignField: '_id',
        pipeline: [{ $project: { title: 1 } }],
        as: 'sourceDocument',
      },
    },
  ]);

  return results.map((result) => ({
    chunkId: result._id,
    documentId: result.document,
    documentTitle: result.sourceDocument[0]?.title ?? 'Untitled',
    text: result.text,
    score: result.score,
  }));
}
