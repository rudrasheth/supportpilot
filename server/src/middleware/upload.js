import path from 'node:path';
import multer from 'multer';
import { MAX_UPLOAD_BYTES, UPLOAD_SOURCE_TYPES } from '../constants/document.constants.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * One file, in memory (it is parsed and discarded, never stored), at most 5 MB.
 * The extension decides the type: browsers report .md files with inconsistent mimetypes, and the
 * content is validated anyway when it is parsed.
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, fields: 5 },
  fileFilter(_req, file, callback) {
    const extension = path.extname(file.originalname).toLowerCase();
    if (UPLOAD_SOURCE_TYPES[extension]) return callback(null, true);
    callback(new ApiError(400, 'UNSUPPORTED_FILE', 'Only PDF, .txt and .md files are supported'));
  },
});

export const uploadSingleFile = upload.single('file');
