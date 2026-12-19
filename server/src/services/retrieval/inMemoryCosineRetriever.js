import { Chunk } from '../../models/Chunk.js';
import { cosineSimilarity, toVectorSearchScore } from '../../utils/cosineSimilarity.js';

/**
 * Scores every chunk of the bot in process. Fine for tests and small knowledge bases; Atlas
 * vector search is the production path because this loads all of a bot's embeddings per question.
 * @type {import('./index.js').Retriever['retrieve']}
 */
export async function retrieveInMemory({ botId, queryVector, limit }) {
  const chunks = await Chunk.find({ bot: botId })
    .select('text embedding document')
    .populate('document', 'title')
    .lean();

  return chunks
    .map((chunk) => ({
      chunkId: chunk._id,
      documentId: chunk.document?._id,
      documentTitle: chunk.document?.title ?? 'Untitled',
      text: chunk.text,
      score: toVectorSearchScore(cosineSimilarity(queryVector, chunk.embedding)),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
