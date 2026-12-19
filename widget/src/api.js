import { createSseParser } from './sse.js';

// Visitors see plain sentences, not API codes.
const FRIENDLY_MESSAGES = {
  0: "Can't reach the line. Check your connection and try again.",
  403: "This assistant isn't enabled on this site.",
  404: 'This assistant is no longer available.',
  429: 'Too many messages at once — please wait a moment.',
  502: 'The assistant is having trouble right now. Please try again shortly.',
};

export class WidgetError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'WidgetError';
    this.status = status;
  }
}

async function toWidgetError(response) {
  const body = await response.json().catch(() => null);
  const message =
    FRIENDLY_MESSAGES[response.status] ?? body?.error?.message ?? 'Something went wrong.';
  return new WidgetError(response.status, message);
}

/**
 * The widget's four calls to /api/widget. No cookies are sent (cross-site, credentials omitted):
 * the siteKey plus the page's Origin header is what identifies the bot.
 * @param {{ apiBase: string, siteKey: string, fetch: typeof fetch }} options
 */
export function createApi({ apiBase, siteKey, fetch }) {
  async function call(path, init) {
    let response;
    try {
      response = await fetch(`${apiBase}/api/widget${path}`, { credentials: 'omit', ...init });
    } catch (error) {
      if (error.name === 'AbortError') throw error;
      throw new WidgetError(0, FRIENDLY_MESSAGES[0]);
    }
    if (!response.ok) throw await toWidgetError(response);
    return response;
  }

  const post = (path, body, signal) =>
    call(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ siteKey, ...body }),
      signal,
    });

  return {
    async getConfig() {
      const response = await call(`/config/${encodeURIComponent(siteKey)}`);
      return (await response.json()).bot;
    },

    /** Streams one answer; calls onEvent for each SSE event (sources, token, done, error). */
    async ask(body, { signal, onEvent }) {
      const response = await post('/chat', body, signal);
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      const parse = createSseParser();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) return;
        for (const event of parse(value)) onEvent(event);
      }
    },

    sendFeedback: (messageId, rating) => post('/feedback', { messageId, rating }),
    sendHandoff: (body) => post('/handoff', body),
  };
}
