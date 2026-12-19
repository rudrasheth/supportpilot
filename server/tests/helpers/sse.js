// Supertest buffers text/event-stream oddly; collect the raw text and split it into events.
function collectText(res, callback) {
  let body = '';
  res.setEncoding('utf8');
  res.on('data', (chunk) => {
    body += chunk;
  });
  res.on('end', () => callback(null, body));
}

/** `event: x\ndata: {...}\n\n` blocks → [{ event, data }]. */
export function parseSse(text) {
  return text
    .split('\n\n')
    .filter((block) => block.trim())
    .map((block) => ({
      event: /^event: (.+)$/m.exec(block)?.[1],
      data: JSON.parse(/^data: (.+)$/m.exec(block)?.[1] ?? 'null'),
    }));
}

/**
 * Sends a supertest request whose response may be SSE (success) or JSON (an error before the
 * stream started). Returns the status plus whichever of `events` / `json` applies.
 */
export async function sendStreaming(request) {
  const res = await request.buffer(true).parse(collectText);
  const isStream = res.headers['content-type']?.startsWith('text/event-stream');
  return {
    status: res.status,
    events: isStream ? parseSse(res.body) : [],
    json: isStream ? null : JSON.parse(res.body || 'null'),
  };
}

export function answerText(events) {
  return events
    .filter((e) => e.event === 'token')
    .map((e) => e.data.text)
    .join('');
}
