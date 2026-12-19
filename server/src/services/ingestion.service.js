import { Chunk } from '../models/Chunk.js';
import { Document } from '../models/Document.js';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';
import { chunkText, estimateTokens } from './chunker.js';
import { getLLMProvider } from './llm/provider.js';
import { extractText } from './textExtraction.js';

const GENERIC_FAILURE = 'Processing failed. Please try again.';

/**
 * Creates the document as `processing` and returns straight away; the slow part (extraction,
 * embedding calls) runs after the HTTP response, so a 5 MB PDF never holds a request open.
 * The dashboard polls the document's status.
 */
export async function ingestDocument({ botId, title, sourceType, buffer }) {
  const document = await Document.create({ bot: botId, title, sourceType });
  setImmediate(() => processDocument(document, buffer));
  return document;
}

async function markFailed(document, error) {
  logger.warn('Document ingestion failed', {
    documentId: String(document._id),
    message: error.message,
  });
  // Our own errors carry messages written for the owner; anything else stays generic.
  const message = error instanceof ApiError ? error.message : GENERIC_FAILURE;
  try {
    await Chunk.deleteMany({ document: document._id });
    await Document.updateOne({ _id: document._id }, { status: 'failed', error: message });
  } catch (cleanupError) {
    logger.error('Could not mark document as failed', { message: cleanupError.message });
  }
}

/** Extract → chunk → embed → store. Never throws: every failure ends as status "failed". */
export async function processDocument(document, buffer) {
  try {
    const text = await extractText(buffer, document.sourceType);
    const pieces = chunkText(text);
    const embeddings = await getLLMProvider().embedTexts(pieces, {
      taskType: 'RETRIEVAL_DOCUMENT',
    });

    await Chunk.insertMany(
      pieces.map((piece, position) => ({
        bot: document.bot,
        document: document._id,
        text: piece,
        embedding: embeddings[position],
        position,
        tokenEstimate: estimateTokens(piece),
      })),
    );

    const { matchedCount } = await Document.updateOne(
      { _id: document._id },
      { status: 'ready', charCount: text.length, chunkCount: pieces.length },
    );
    // The owner deleted the document while it was processing: don't leave its chunks behind.
    if (matchedCount === 0) await Chunk.deleteMany({ document: document._id });
  } catch (error) {
    await markFailed(document, error);
  }
}
