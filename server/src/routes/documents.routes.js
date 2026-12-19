import { Router } from 'express';
import {
  deleteDocument,
  listDocuments,
  pasteText,
  uploadDocument,
} from '../controllers/documents.controller.js';
import { uploadSingleFile } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  documentIdParams,
  pasteDocumentSchema,
  uploadDocumentSchema,
} from '../validators/document.validators.js';

// Mounted at /api/bots/:botId/documents after requireAuth + loadOwnedBot; mergeParams exposes
// :botId here.
export const documentsRouter = Router({ mergeParams: true });

documentsRouter.get('/', listDocuments);
documentsRouter.post(
  '/',
  uploadSingleFile,
  validate({ body: uploadDocumentSchema }),
  uploadDocument,
);
documentsRouter.post('/text', validate({ body: pasteDocumentSchema }), pasteText);
documentsRouter.delete('/:docId', validate({ params: documentIdParams }), deleteDocument);
