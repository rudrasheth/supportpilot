import { getBotStats } from '../services/analytics.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// req.bot is set (and ownership checked) by loadOwnedBot.
export const getStats = asyncHandler(async (req, res) => {
  res.json(await getBotStats(req.bot._id, req.validated.query.range));
});
