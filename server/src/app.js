import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { apiRouter } from './routes/index.js';
import { widgetRouter } from './routes/widget.routes.js';
import { createWidgetScriptHandler } from './routes/widgetScript.js';
import { logger } from './utils/logger.js';

const JSON_BODY_LIMIT = '100kb';

function logRequests(req, res, next) {
  const startedAt = process.hrtime.bigint();
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    logger.info(`${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs.toFixed(1)}ms`);
  });
  next();
}

/**
 * Builds the Express app without listening, so Supertest can drive it in tests and server.js
 * owns the process concerns (port, DB connection, shutdown).
 * @param {{ widgetScriptPath?: string }} [options] tests can point /widget.js at a fixture
 */
export function createApp({ widgetScriptPath } = {}) {
  const app = express();

  // How many proxy hops to trust when reading X-Forwarded-For, so req.ip (and the rate limiters)
  // see the real client. Per-deploy setting: see TRUST_PROXY in .env.example.
  app.set('trust proxy', env.TRUST_PROXY);

  app.use(helmet());
  app.use(logRequests);

  // The embeddable script itself (the URL in the install snippet).
  app.get('/widget.js', createWidgetScriptHandler(widgetScriptPath));

  // Public widget API first: it has its own CORS, body limit and rate limits, and must not get
  // the dashboard's credentialed CORS below (which would answer its preflights with a refusal).
  app.use('/api/widget', widgetRouter);

  // Dashboard API: credentialed CORS for the dashboard origin only, cookie sessions.
  app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
  app.use(express.json({ limit: JSON_BODY_LIMIT }));
  app.use(cookieParser());
  app.use('/api', apiLimiter, apiRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
