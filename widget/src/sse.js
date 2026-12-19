/**
 * Incremental Server-Sent Events parser (same as the dashboard's; duplicated on purpose so the
 * widget stays one dependency-free file). Buffers until a blank line ends each event.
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
        // Skip a malformed event rather than dropping the whole answer.
      }
    }
    return events;
  };
}
