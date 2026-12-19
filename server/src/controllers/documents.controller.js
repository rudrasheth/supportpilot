import path from 'node:path';
import { MAX_TITLE_LENGTH, UPLOAD_SOURCE_TYPES } from '../constants/document.constants.js';
import * as documentService from '../services/document.service.js';
import { ingestDocument } from '../services/ingestion.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// req.bot is set (and ownership checked) by loadOwnedBot on the parent route.

export const listDocuments = asyncHandler(async (req, res) => {
  const documents = await documentService.listDocuments(req.bot._id);
  res.json({ documents });
});

// 202 Accepted: the document exists but is still being processed.
export const uploadDocument = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('Attach a PDF, .txt or .md file in the "file" field');

  const { originalname, buffer } = req.file;
  const document = await ingestDocument({
    botId: req.bot._id,
    title: req.validated.body.title ?? originalname.slice(0, MAX_TITLE_LENGTH),
    sourceType: UPLOAD_SOURCE_TYPES[path.extname(originalname).toLowerCase()],
    buffer,
  });
  res.status(202).json({ document });
});

export const pasteText = asyncHandler(async (req, res) => {
  const { title, text } = req.validated.body;
  const document = await ingestDocument({
    botId: req.bot._id,
    title,
    sourceType: 'paste',
    buffer: Buffer.from(text, 'utf8'),
  });
  res.status(202).json({ document });
});

export const deleteDocument = asyncHandler(async (req, res) => {
  const document = await documentService.getBotDocument(req.bot._id, req.validated.params.docId);
  await documentService.deleteDocument(document);
  res.status(204).end();
});
