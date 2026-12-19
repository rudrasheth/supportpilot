import { toApiError } from '../api/http.js';

/**
 * Incremental Server-Sent Events parser. Network chunks can split an event anywhere, so text is
 * buffered until a blank line ends each `event:` / `data:` block.
 * @returns {(chunk: string) => { event: string, data: unknown }[]}
 */
export function createSseParser() {
  let buffer = '';

  return function push(chunk) {
    buffer += chunk.replace(/\r\n/g, '\n');
    const events = [];
    let boundary = buffer.indexOf('\n\n');
    while (boundary !== -1) {
      const block = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      boundary = buffer.indexOf('\n\n');

      let event = 'message';
      const dataLines = [];
      for (const line of block.split('\n')) {
        if (line.startsWith('event:')) event = line.slice(6).trim();
        else if (line.startsWith('data:')) dataLines.push(line.slice(5).trimStart());
      }
      if (dataLines.length === 0) continue;
      try {
        events.push({ event, data: JSON.parse(dataLines.join('\n')) });
      } catch {
        // A malformed event is skipped rather than ending the whole answer.
      }
    }
    return events;
  };
}

/**
 * POSTs to an SSE endpoint and calls `onEvent` for each event as it arrives. EventSource can't send
 * a POST body, hence fetch + ReadableStream. Errors before the stream starts (validation, 502)
 * arrive as normal JSON and are thrown as ApiError.
 */
export async function streamEvents(path, { body, signal, onEvent }) {
  // Use VITE_API_URL for production, fallback to relative path for development proxy
  const API_BASE_URL = import.meta.env.VITE_API_URL || '';
  
  const response = await fetch(`${API_BASE_URL}/api${path}`, {
    method: 'POST',
    credentials: API_BASE_URL ? 'include' : 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) {
    throw toApiError(response.status, await response.json().catch(() => null));
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  const parse = createSseParser();
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    for (const event of parse(value)) onEvent(event);
  }
}
