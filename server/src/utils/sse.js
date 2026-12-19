/**
 * Server-Sent Events over a plain HTTP response: `event: <name>\ndata: <json>\n\n` per message.
 * The client reads it with fetch + ReadableStream, because EventSource can't send a POST body.
 */
export function openEventStream(res) {
  res.status(200).set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    // Stops nginx-style proxies from buffering the stream into one late response.
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();

  return {
    send(event, data) {
      if (!res.writableEnded) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    },
    end() {
      if (!res.writableEnded) res.end();
    },
  };
}

/** An AbortSignal that fires if the client disconnects before the response is finished. */
export function abortOnDisconnect(res) {
  const controller = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) controller.abort();
  });
  return controller.signal;
}
