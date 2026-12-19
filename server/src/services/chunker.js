/**
 * Splits a document into retrieval-sized pieces. Pure: same text in, same chunks out.
 *
 * Why these choices:
 * - ~800 characters is a paragraph or two: specific enough to match one question, large enough to
 *   carry the answer's context.
 * - ~150 characters of overlap repeats the end of each chunk at the start of the next, so a fact
 *   that straddles a boundary is still whole in one of them.
 * - Paragraphs are kept together when they fit; longer ones are split on sentences, then words.
 *   Nothing is cut mid-word, except a single "word" longer than a whole chunk (e.g. a huge URL).
 * A chunk can therefore reach size + overlap characters.
 */
export const DEFAULT_CHUNK_SIZE = 800;
export const DEFAULT_CHUNK_OVERLAP = 150;

const PARAGRAPH_BREAK = /\n\s*\n/;
const SENTENCE_END = /(?<=[.!?])\s+/;

// Greedily joins units with `separator` into strings no longer than `size`.
function packUnits(units, size, separator) {
  const packed = [];
  let current = '';
  for (const unit of units) {
    const candidate = current ? `${current}${separator}${unit}` : unit;
    if (candidate.length <= size) {
      current = candidate;
    } else {
      if (current) packed.push(current);
      current = unit;
    }
  }
  if (current) packed.push(current);
  return packed;
}

function hardCut(word, size) {
  const pieces = [];
  for (let start = 0; start < word.length; start += size) {
    pieces.push(word.slice(start, start + size));
  }
  return pieces;
}

function splitLongText(text, size) {
  const fitToSize = (unit) => (unit.length > size ? hardCut(unit, size) : [unit]);
  const sentences = text.split(SENTENCE_END).flatMap((sentence) => {
    if (sentence.length <= size) return [sentence];
    return packUnits(sentence.split(' ').flatMap(fitToSize), size, ' ');
  });
  return packUnits(sentences, size, ' ');
}

// The last ~`overlap` characters of a chunk, starting at a word boundary.
function overlapTail(chunk, overlap) {
  if (overlap <= 0) return '';
  if (chunk.length <= overlap) return chunk;
  const tail = chunk.slice(-overlap);
  const firstSpace = tail.search(/\s/);
  return firstSpace === -1 ? '' : tail.slice(firstSpace).trim();
}

/** @returns {string[]} chunks in document order; [] for blank text. */
export function chunkText(
  text,
  { size = DEFAULT_CHUNK_SIZE, overlap = DEFAULT_CHUNK_OVERLAP } = {},
) {
  const pieces = text
    .split(PARAGRAPH_BREAK)
    .map((paragraph) => paragraph.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .flatMap((paragraph) =>
      paragraph.length <= size ? [paragraph] : splitLongText(paragraph, size),
    );

  const chunks = [];
  let current = '';
  for (const piece of pieces) {
    if (current && current.length + 2 + piece.length > size) {
      chunks.push(current);
      const tail = overlapTail(current, overlap);
      current = tail ? `${tail}\n\n${piece}` : piece;
    } else {
      current = current ? `${current}\n\n${piece}` : piece;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

/** Rough token count (~4 characters per token in English) for prompt budgeting. */
export function estimateTokens(text) {
  return Math.ceil(text.length / 4);
}
