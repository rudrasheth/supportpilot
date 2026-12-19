import { Bot } from '../models/Bot.js';
import { ApiError } from '../utils/ApiError.js';
import { generateSiteKey } from '../utils/siteKey.js';
import { deleteBotKnowledge } from './document.service.js';
import { deleteBotActivity } from './inbox.service.js';

export function listBots(ownerId) {
  return Bot.find({ owner: ownerId }).sort({ createdAt: -1 });
}

export function createBot(ownerId, data) {
  // owner comes from the session, never from the request body.
  return Bot.create({ ...data, owner: ownerId });
}

/**
 * The single ownership check. Filtering by owner in the query (rather than loading the bot and
 * comparing afterwards) means another user's bot is indistinguishable from a missing one: both 404.
 */
export async function getOwnedBot(ownerId, botId) {
  const bot = await Bot.findOne({ _id: botId, owner: ownerId });
  if (!bot) throw ApiError.notFound('Bot not found');
  return bot;
}

// The functions below take a bot already loaded through getOwnedBot.

export function updateBot(bot, changes) {
  bot.set(changes);
  return bot.save();
}

export async function deleteBot(bot) {
  // Children first: if a step fails, the bot still exists and the delete can simply be retried,
  // instead of leaving orphaned data nothing points to.
  await deleteBotKnowledge(bot._id);
  await deleteBotActivity(bot._id);
  await bot.deleteOne();
}

export function rotateSiteKey(bot) {
  // The old key stops working at once: any page still embedding it gets "unknown site key".
  bot.siteKey = generateSiteKey();
  return bot.save();
}
