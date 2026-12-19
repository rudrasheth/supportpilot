import { toApiError } from '../middleware/errorHandler.js';
import { toPublicSources } from '../services/chat.service.js';
import { logger } from '../utils/logger.js';
import { openEventStream } from '../utils/sse.js';

/**
 * Writes a prepared answer as SSE: `sources`, then one `token` per piece, then `done`
 * (or `error` if the model fails mid-answer). Shared by the playground and the widget.
 *
 * @param {import('express').Response} res
 * @param {object} options
 * @param {import('../services/chat.service.js').PreparedAnswer} options.prepared
 * @param {AbortSignal} options.signal fires when the client disconnects
 * @param {object} [options.meta] extra fields for the `sources` and `done` events
 * @param {(answer: string) => Promise<object>} [options.onComplete] runs once the full answer is
 *   known (e.g. to save it); its result is merged into `done`
 */
export async function streamAnswer(res, { prepared, signal, meta = {}, onComplete }) {
  const stream = openEventStream(res);
  stream.send('sources', { sources: toPublicSources(prepared.sources), ...meta });

  let answer = '';
  try {
    for await (const text of prepared.tokens) {
      answer += text;
      stream.send('token', { text });
    }
    // The visitor left mid-answer: nothing to finish or save.
    if (signal.aborted) return;

    const extra = onComplete ? await onComplete(answer.trim()) : {};
    stream.send('done', {
      answered: prepared.answered,
      handoff: !prepared.answered,
      ...meta,
      ...extra,
    });
  } catch (error) {
    const apiError = toApiError(error);
    if (apiError.status >= 500) logger.error('Chat stream failed', { message: error.message });
    stream.send('error', { code: apiError.code, message: apiError.message });
  } finally {
    stream.end();
  }
}
