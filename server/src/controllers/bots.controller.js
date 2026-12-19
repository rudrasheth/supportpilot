import * as botService from '../services/bot.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listBots = asyncHandler(async (req, res) => {
  const bots = await botService.listBots(req.user._id);
  res.json({ bots });
});

export const createBot = asyncHandler(async (req, res) => {
  const bot = await botService.createBot(req.user._id, req.validated.body);
  res.status(201).json({ bot });
});

// req.bot is set (and ownership checked) by loadOwnedBot.
export function getBot(req, res) {
  res.json({ bot: req.bot });
}

export const updateBot = asyncHandler(async (req, res) => {
  const bot = await botService.updateBot(req.bot, req.validated.body);
  res.json({ bot });
});

export const deleteBot = asyncHandler(async (req, res) => {
  await botService.deleteBot(req.bot);
  res.status(204).end();
});

export const rotateSiteKey = asyncHandler(async (req, res) => {
  const bot = await botService.rotateSiteKey(req.bot);
  res.json({ bot });
});
