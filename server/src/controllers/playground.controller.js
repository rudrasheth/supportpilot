import { prepareAnswer } from '../services/chat.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { abortOnDisconnect } from '../utils/sse.js';
import { streamAnswer } from './streamAnswer.js';

/**
 * The owner's test chat. Same answering path as the widget, but nothing is saved and unanswered
 * questions aren't logged, so testing never skews the bot's real stats.
 */
export const playgroundChat = asyncHandler(async (req, res) => {
  const { question, history } = req.validated.body;
  const signal = abortOnDisconnect(res);

  const prepared = await prepareAnswer({ bot: req.bot, question, history, signal });
  await streamAnswer(res, { prepared, signal });
});
