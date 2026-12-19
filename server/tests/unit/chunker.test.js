import { chunkText, estimateTokens } from '../../src/services/chunker.js';

const SIZE = 800;
const OVERLAP = 150;

function paragraph(seed, words = 60) {
  return Array.from({ length: words }, (_, i) => `word${seed}x${i}`).join(' ');
}

describe('chunkText', () => {
  it('returns no chunks for blank text', () => {
    expect(chunkText('   \n\n  ')).toEqual([]);
  });

  it('keeps short text as one chunk with whitespace tidied', () => {
    expect(chunkText('We open at  9am.\n\nWe close at 6pm.')).toEqual([
      'We open at 9am.\n\nWe close at 6pm.',
    ]);
  });

  describe('a long multi-paragraph document', () => {
    const text = Array.from({ length: 12 }, (_, i) => paragraph(i)).join('\n\n');
    const chunks = chunkText(text);
    const originalWords = new Set(text.split(/\s+/));

    it('splits into several chunks no longer than size + overlap', () => {
      expect(chunks.length).toBeGreaterThan(3);
      for (const chunk of chunks) expect(chunk.length).toBeLessThanOrEqual(SIZE + OVERLAP);
    });

    it('never cuts a word in half', () => {
      for (const chunk of chunks) {
        for (const word of chunk.split(/\s+/)) expect(originalWords.has(word)).toBe(true);
      }
    });

    it('starts each chunk with the tail of the previous one', () => {
      for (let i = 1; i < chunks.length; i += 1) {
        const firstWord = chunks[i].split(/\s+/)[0];
        expect(chunks[i - 1].slice(-OVERLAP)).toContain(firstWord);
      }
    });

    it('covers every word of the original', () => {
      const covered = new Set(chunks.flatMap((chunk) => chunk.split(/\s+/)));
      expect(covered).toEqual(originalWords);
    });
  });

  it('splits a single huge paragraph on sentence and word boundaries', () => {
    const sentences = Array.from({ length: 40 }, (_, i) => `Sentence number ${i} is here.`);
    const chunks = chunkText(sentences.join(' '));

    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) expect(chunk.length).toBeLessThanOrEqual(SIZE + OVERLAP);
  });

  it('hard-cuts only a "word" longer than a whole chunk', () => {
    const chunks = chunkText(`see ${'x'.repeat(2000)} done`, { size: 800, overlap: 0 });
    expect(chunks.every((chunk) => chunk.length <= 800)).toBe(true);
  });
});

describe('estimateTokens', () => {
  it('estimates about four characters per token', () => {
    expect(estimateTokens('a'.repeat(400))).toBe(100);
  });
});
