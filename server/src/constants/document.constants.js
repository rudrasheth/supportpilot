export const SOURCE_TYPES = ['pdf', 'text', 'markdown', 'paste'];
export const DOCUMENT_STATUSES = ['processing', 'ready', 'failed'];

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_TITLE_LENGTH = 120;
// Keeps a paste under the API's 100 KB JSON body limit, even with multi-byte characters mixed in.
export const MAX_PASTE_CHARS = 90_000;

// File extension → sourceType. Anything not listed is rejected at upload.
export const UPLOAD_SOURCE_TYPES = { '.pdf': 'pdf', '.txt': 'text', '.md': 'markdown' };
