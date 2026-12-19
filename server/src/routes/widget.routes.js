import cors from 'cors';
import express, { Router } from 'express';
import {
  getWidgetConfig,
  widgetChat,
  widgetFeedback,
  widgetHandoff,
} from '../controllers/widget.controller.js';
import { handoffLimiter, widgetChatLimiter, widgetLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { loadWidgetBot } from '../middleware/widgetAccess.js';
import {
  widgetChatSchema,
  widgetConfigParams,
  widgetFeedbackSchema,
  widgetHandoffSchema,
} from '../validators/widget.validators.js';

/**
 * The public API the embedded widget calls from customers' websites. Mounted before the dashboard's
 * CORS, cookie and CSRF handling because none of that applies here: no cookies are used, any page
 * may *read* responses (CORS "*"), and whether a site may *use* the bot is decided per request by
 * loadWidgetBot against the bot's allowed domains. Preflights carry no body (so no siteKey), which
 * is why CORS itself can't be per-bot.
 */
export const widgetRouter = Router();

widgetRouter.use(cors({ origin: '*', methods: ['GET', 'POST'], maxAge: 600 }));
widgetRouter.use(express.json({ limit: '16kb' }));
widgetRouter.use(widgetLimiter);

widgetRouter.get(
  '/config/:siteKey',
  validate({ params: widgetConfigParams }),
  loadWidgetBot,
  getWidgetConfig,
);
widgetRouter.post(
  '/chat',
  widgetChatLimiter,
  validate({ body: widgetChatSchema }),
  loadWidgetBot,
  widgetChat,
);
widgetRouter.post(
  '/feedback',
  validate({ body: widgetFeedbackSchema }),
  loadWidgetBot,
  widgetFeedback,
);
widgetRouter.post(
  '/handoff',
  handoffLimiter,
  validate({ body: widgetHandoffSchema }),
  loadWidgetBot,
  widgetHandoff,
);
