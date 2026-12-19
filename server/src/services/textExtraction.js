// The package's main entry runs a debug self-test that reads a sample PDF from disk when imported
// as an ES module; the library file itself has no such side effect.
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { ApiError } from '../utils/ApiError.js';

/** Tidies extracted text without destroying paragraph breaks, which the chunker relies on. */
const BYTE_ORDER_MARK = 0xfeff;

export function normalizeText(raw) {
  const withoutBom = raw.charCodeAt(0) === BYTE_ORDER_MARK ? raw.slice(1) : raw;
  return withoutBom
    .replaceAll(String.fromCharCode(0), '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function readPdf(buffer) {
  try {
    const { text } = await pdfParse(buffer);
    return text;
  } catch {
    throw ApiError.badRequest('Could not read this PDF. Is it damaged or password-protected?');
  }
}

/**
 * @param {Buffer} buffer file contents
 * @param {'pdf' | 'text' | 'markdown'} sourceType
 * @returns {Promise<string>} normalised text
 */
export async function extractText(buffer, sourceType) {
  const raw = sourceType === 'pdf' ? await readPdf(buffer) : buffer.toString('utf8');
  const text = normalizeText(raw);
  if (!text) {
    throw ApiError.badRequest(
      'No readable text found. Scanned PDFs (images only) are not supported.',
    );
  }
  return text;
}
