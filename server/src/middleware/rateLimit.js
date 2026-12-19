import rateLimit from 'express-rate-limit';
import { ApiError } from '../utils/ApiError.js';

const FIFTEEN_MINUTES = 15 * 60 * 1000;

/**
 * Builds a limiter whose 429 goes through errorHandler, so it has the same JSON shape as every
 * other error. Extra express-rate-limit options (keyGenerator, skipSuccessfulRequests…) pass
 * straight through; later phases reuse this for the per-siteKey widget limiter.
 */
export function createRateLimiter({ windowMs, limit, message, ...options }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, _res, next) => next(ApiError.tooManyRequests(message)),
    ...options,
  });
}

// Generous ceiling for the whole API; it stops runaway scripts, not normal dashboard use.
export const apiLimiter = createRateLimiter({ windowMs: FIFTEEN_MINUTES, limit: 300 });

// Only failed attempts count, so it slows password guessing without ever locking out someone
// who simply logs in and out a lot.
export const authLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES,
  limit: 10,
  skipSuccessfulRequests: true,
  message: 'Too many failed attempts. Please wait a few minutes and try again.',
});

const ONE_MINUTE = 60 * 1000;

// Every widget request (config, feedback, handoff…) per visitor IP: a backstop against scripts.
export const widgetLimiter = createRateLimiter({ windowMs: ONE_MINUTE, limit: 60 });

// Each chat message costs an embedding and an LLM call, so it is limited per bot *and* visitor:
// one noisy visitor can't exhaust a bot's quota, and one bot's traffic doesn't throttle another's.
export const widgetChatLimiter = createRateLimiter({
  windowMs: ONE_MINUTE,
  limit: 20,
  keyGenerator: (req) => `${req.body?.siteKey}:${req.ip}`,
  message: 'You are sending messages too quickly. Please wait a moment.',
});

// Handoffs reach a human's inbox; a handful per visitor is plenty.
export const handoffLimiter = createRateLimiter({ windowMs: FIFTEEN_MINUTES, limit: 5 });
