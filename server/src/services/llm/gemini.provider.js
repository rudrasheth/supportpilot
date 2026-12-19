import { GoogleGenAI } from '@google/genai';
import { ApiError } from '../../utils/ApiError.js';
import { logger } from '../../utils/logger.js';

// Gemini's batch embedding endpoint accepts at most 100 inputs per call.
const MAX_EMBED_BATCH = 100;
// Low: support answers should stick to the sources, not be creative.
const CHAT_TEMPERATURE = 0.2;
const CHAT_FAILURE = 'The AI service is unavailable right now. Please try again.';

/** @returns {import('./provider.js').LLMProvider} */
export function createGeminiProvider({
  GEMINI_API_KEY,
  CHAT_MODEL,
  EMBEDDING_MODEL,
  EMBEDDING_DIM,
}) {
  const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

  // A visitor closing the chat aborts the call on purpose; that is not a vendor failure.
  function toChatError(error, signal) {
    if (signal?.aborted) return null;
    logger.error('Gemini chat failed', { message: error.message });
    return ApiError.badGateway(CHAT_FAILURE);
  }

  async function* streamChat({ systemInstruction, contents, signal }) {
    let stream;
    try {
      stream = await ai.models.generateContentStream({
        model: CHAT_MODEL,
        contents,
        config: { systemInstruction, temperature: CHAT_TEMPERATURE, abortSignal: signal },
      });
    } catch (error) {
      const chatError = toChatError(error, signal);
      if (chatError) throw chatError;
      return;
    }
    try {
      for await (const chunk of stream) {
        if (chunk.text) yield chunk.text;
      }
    } catch (error) {
      const chatError = toChatError(error, signal);
      if (chatError) throw chatError;
    }
  }

  async function embedBatch(texts, taskType) {
    const response = await ai.models.embedContent({
      model: EMBEDDING_MODEL,
      contents: texts,
      // Smaller vectors than the model's default: cheaper to store and search, and must match the
      // Atlas index's numDimensions.
      config: { taskType, outputDimensionality: EMBEDDING_DIM },
    });
    return response.embeddings.map((embedding) => embedding.values);
  }

  return {
    name: 'gemini',
    streamChat,

    async embedTexts(texts, { taskType = 'RETRIEVAL_DOCUMENT' } = {}) {
      const vectors = [];
      try {
        for (let start = 0; start < texts.length; start += MAX_EMBED_BATCH) {
          const batch = texts.slice(start, start + MAX_EMBED_BATCH);
          vectors.push(...(await embedBatch(batch, taskType)));
        }
      } catch (error) {
        // The vendor's message can include request details; log it, show the user a plain one.
        logger.error('Gemini embedding failed', { message: error.message });
        throw ApiError.badGateway('Could not create embeddings right now. Please try again.');
      }
      return vectors;
    },
  };
}
