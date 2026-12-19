import { getOwnedBot } from '../services/bot.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { botIdParams } from '../validators/common.validators.js';

/**
 * Put on every /api/bots/:botId/* route (after requireAuth). Validates the id, then loads the bot
 * only if the logged-in user owns it, so controllers can trust `req.bot` without re-checking.
 */
export const loadOwnedBot = asyncHandler(async (req, _res, next) => {
  const { botId } = botIdParams.parse(req.params);
  req.bot = await getOwnedBot(req.user._id, botId);
  next();
});
