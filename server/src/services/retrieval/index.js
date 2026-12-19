import { env } from '../../config/env.js';
import { retrieveFromAtlas } from './atlasVectorRetriever.js';
import { retrieveInMemory } from './inMemoryCosineRetriever.js';

/**
 * Two strategies behind one shape, chosen by VECTOR_STRATEGY: Atlas $vectorSearch in production,
 * in-memory cosine in tests (mongodb-memory-server has no vector search) or before the Atlas index
 * exists. Both return scores on the same 0–1 scale.
 *
 * @typedef {object} RetrievedChunk
 * @property {*} chunkId
 * @property {*} documentId
 * @property {string} documentTitle
 * @property {string} text
 * @property {number} score 0–1, higher is closer
 *
 * @typedef {object} Retriever
 * @property {string} name
 * @property {(query: { botId: *, queryVector: number[], limit: number }) => Promise<RetrievedChunk[]>} retrieve
 *   Best matches first.
 */

/** @returns {Retriever} */
export function getRetriever() {
  return env.VECTOR_STRATEGY === 'atlas'
    ? { name: 'atlas', retrieve: retrieveFromAtlas }
    : { name: 'local', retrieve: retrieveInMemory };
}
