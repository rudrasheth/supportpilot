import { isDevelopment } from '../config/env.js';
import { Bot } from '../models/Bot.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { siteKeySchema } from '../validators/widget.validators.js';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

/**
 * Pure check: is a page on `origin` allowed to use a bot with these domains?
 * Exact hostname match; localhost is accepted only when `allowLocalhost` (development).
 */
export function isOriginAllowed(origin, allowedDomains, { allowLocalhost = false } = {}) {
  let hostname;
  try {
    ({ hostname } = new URL(origin));
  } catch {
    return false;
  }
  return allowedDomains.includes(hostname) || (allowLocalhost && LOCAL_HOSTS.has(hostname));
}

/**
 * For every widget request: find the bot by its public siteKey, then require the browser's Origin
 * to be one of the bot's allowed domains, so another website can't embed someone else's bot and
 * spend their AI quota. Browsers always send Origin on these cross-site requests and scripts can't
 * forge it; a request without one is refused.
 */
export const loadWidgetBot = asyncHandler(async (req, _res, next) => {
  const siteKey = req.params.siteKey ?? req.body?.siteKey;
  const bot = siteKeySchema.safeParse(siteKey).success ? await Bot.findOne({ siteKey }) : null;
  if (!bot) throw ApiError.notFound('Unknown site key');

  const origin = req.get('Origin');
  if (!origin || !isOriginAllowed(origin, bot.allowedDomains, { allowLocalhost: isDevelopment })) {
    throw ApiError.forbidden('This website is not allowed to use this assistant');
  }

  req.bot = bot;
  next();
});
