import { env } from '../config/env.js';

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
const minLevel = env.NODE_ENV === 'production' ? LEVELS.info : LEVELS.debug;

function write(level, message, meta = {}) {
  // Tests assert on behaviour, not log output; silence keeps the Jest report readable.
  if (env.NODE_ENV === 'test' || LEVELS[level] < minLevel) return;

  const time = new Date().toISOString();
  const stream = LEVELS[level] >= LEVELS.warn ? process.stderr : process.stdout;

  if (env.NODE_ENV === 'production') {
    // One JSON object per line, which log collectors can parse without config.
    stream.write(`${JSON.stringify({ time, level, message, ...meta })}\n`);
    return;
  }
  const extra = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
  stream.write(`${time} ${level.toUpperCase().padEnd(5)} ${message}${extra}\n`);
}

export const logger = {
  debug: (message, meta) => write('debug', message, meta),
  info: (message, meta) => write('info', message, meta),
  warn: (message, meta) => write('warn', message, meta),
  error: (message, meta) => write('error', message, meta),
};
