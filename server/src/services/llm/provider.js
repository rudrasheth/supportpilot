import { env } from '../../config/env.js';
import { createGeminiProvider } from './gemini.provider.js';
import { createMockProvider } from './mock.provider.js';

/**
 * Everything the app needs from an AI vendor, so Gemini can be swapped for another vendor (or a
 * fake in tests) without touching ingestion or chat code.
 *
 * @typedef {'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY'} EmbeddingTask
 *   Gemini embeds stored passages and search queries slightly differently for better matching.
 *
 * @typedef {object} LLMProvider
 * @property {string} name
 * @property {(texts: string[], options?: { taskType?: EmbeddingTask }) => Promise<number[][]>}
 *   embedTexts One vector of EMBEDDING_DIM numbers per input text, in order.
 * @property {(request: {
 *   systemInstruction: string,
 *   contents: { role: string, parts: { text: string }[] }[],
 *   signal?: AbortSignal,
 * }) => AsyncIterable<string>} streamChat
 *   Answer text in pieces as the model produces them. Throws ApiError 502 on vendor failure; ends
 *   quietly when `signal` aborts.
 */

let activeProvider;

/** @returns {LLMProvider} the provider chosen by LLM_PROVIDER, created once. */
export function getLLMProvider() {
  activeProvider ??=
    env.LLM_PROVIDER === 'gemini' ? createGeminiProvider(env) : createMockProvider(env);
  return activeProvider;
}

/** Test seam: install a fake provider (e.g. one that fails). Pass null to restore the default. */
export function setLLMProvider(provider) {
  activeProvider = provider ?? undefined;
}
