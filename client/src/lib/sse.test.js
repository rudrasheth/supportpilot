import { describe, expect, it } from 'vitest';
import { createSseParser } from './sse.js';

describe('createSseParser', () => {
  it('parses complete events in order', () => {
    const parse = createSseParser();
    const events = parse(
      'event: sources\ndata: {"sources":[]}\n\nevent: token\ndata: {"text":"Hi"}\n\n',
    );

    expect(events).toEqual([
      { event: 'sources', data: { sources: [] } },
      { event: 'token', data: { text: 'Hi' } },
    ]);
  });

  it('buffers an event split across network chunks', () => {
    const parse = createSseParser();

    expect(parse('event: tok')).toEqual([]);
    expect(parse('en\ndata: {"text":')).toEqual([]);
    expect(parse('"there"}\n\n')).toEqual([{ event: 'token', data: { text: 'there' } }]);
  });

  it('handles CRLF line endings and skips malformed data', () => {
    const parse = createSseParser();
    const events = parse(
      'event: token\r\ndata: {broken\r\n\r\nevent: done\r\ndata: {"answered":true}\r\n\r\n',
    );

    expect(events).toEqual([{ event: 'done', data: { answered: true } }]);
  });
});
