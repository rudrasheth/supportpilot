import { Router } from 'express';
import {
  createBot,
  deleteBot,
  getBot,
  listBots,
  rotateSiteKey,
  updateBot,
} from '../controllers/bots.controller.js';
import { playgroundChat } from '../controllers/playground.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { loadOwnedBot } from '../middleware/loadOwnedBot.js';
import { validate } from '../middleware/validate.js';
import { createBotSchema, updateBotSchema } from '../validators/bot.validators.js';
import { playgroundChatSchema } from '../validators/chat.validators.js';
import { documentsRouter } from './documents.routes.js';
import { inboxRouter } from './inbox.routes.js';

export const botsRouter = Router();

botsRouter.use(requireAuth);

botsRouter.get('/', listBots);
botsRouter.post('/', validate({ body: createBotSchema }), createBot);

// Ownership is checked before the body is validated, so nothing about someone else's bot leaks.
botsRouter.get('/:botId', loadOwnedBot, getBot);
botsRouter.patch('/:botId', loadOwnedBot, validate({ body: updateBotSchema }), updateBot);
botsRouter.delete('/:botId', loadOwnedBot, deleteBot);
botsRouter.post('/:botId/rotate-key', loadOwnedBot, rotateSiteKey);
botsRouter.post(
  '/:botId/playground/chat',
  loadOwnedBot,
  validate({ body: playgroundChatSchema }),
  playgroundChat,
);

botsRouter.use('/:botId/documents', loadOwnedBot, documentsRouter);
botsRouter.use('/:botId', loadOwnedBot, inboxRouter);
