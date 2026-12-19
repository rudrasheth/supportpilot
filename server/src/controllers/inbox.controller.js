import { listFeedback } from '../services/feedback.service.js';
import { listHandoffs, updateHandoffStatus } from '../services/handoff.service.js';
import * as inboxService from '../services/inbox.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// req.bot is set (and ownership checked) by loadOwnedBot.

export const listConversations = asyncHandler(async (req, res) => {
  res.json(await inboxService.listConversations(req.bot._id, req.validated.query));
});

export const getConversation = asyncHandler(async (req, res) => {
  const { conversationId } = req.validated.params;
  res.json(await inboxService.getConversationTranscript(req.bot._id, conversationId));
});

export const listUnanswered = asyncHandler(async (req, res) => {
  const questions = await inboxService.listUnanswered(req.bot._id, req.validated.query);
  res.json({ questions });
});

export const updateUnanswered = asyncHandler(async (req, res) => {
  const { questionId } = req.validated.params;
  const result = await inboxService.updateUnanswered(req.bot._id, questionId, req.validated.body);
  res.json(result);
});

export const listHandoffRequests = asyncHandler(async (req, res) => {
  const handoffs = await listHandoffs(req.bot._id, req.validated.query);
  res.json({ handoffs });
});

export const updateHandoff = asyncHandler(async (req, res) => {
  const { handoffId } = req.validated.params;
  const handoff = await updateHandoffStatus(req.bot._id, handoffId, req.validated.body.status);
  res.json({ handoff });
});

export const listBotFeedback = asyncHandler(async (req, res) => {
  const feedback = await listFeedback(req.bot._id, req.validated.query);
  res.json({ feedback });
});
