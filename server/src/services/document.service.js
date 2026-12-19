import { Chunk } from '../models/Chunk.js';
import { Document } from '../models/Document.js';
import { ApiError } from '../utils/ApiError.js';

export function listDocuments(botId) {
  return Document.find({ bot: botId }).sort({ createdAt: -1 });
}

/** Scoped to the bot (already ownership-checked), so a docId from another bot is a 404. */
export async function getBotDocument(botId, documentId) {
  const document = await Document.findOne({ _id: documentId, bot: botId });
  if (!document) throw ApiError.notFound('Document not found');
  return document;
}

export async function deleteDocument(document) {
  // Chunks first: if the second step fails, the worst case is a document with no chunks, which
  // simply stops being searchable, rather than orphaned chunks that still answer questions.
  await Chunk.deleteMany({ document: document._id });
  await document.deleteOne();
}

/** Removes everything a bot knows; used when the bot itself is deleted. */
export async function deleteBotKnowledge(botId) {
  await Chunk.deleteMany({ bot: botId });
  await Document.deleteMany({ bot: botId });
}
