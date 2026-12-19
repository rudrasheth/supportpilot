// Common words would make every text look alike; leaving them out keeps "similar" meaningful.
const STOP_WORDS = new Set(
  `a an and are as at be by do does for from has have how i in is it its me my of on or our so
   that the this to was we what when where which who why will with you your`.split(/\s+/),
);

// FNV-1a: a tiny, stable string hash, so the same word always lands in the same dimension.
function hashWord(word) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < word.length; i += 1) {
    hash ^= word.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Hashed bag-of-words vector, unit length. Texts sharing words get high cosine similarity, which is
 * all the retrieval logic needs to be tested offline, deterministically and for free.
 */
export function embedText(text, dimensions) {
  const vector = new Array(dimensions).fill(0);
  const words = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  for (const word of words) {
    if (!STOP_WORDS.has(word)) vector[hashWord(word) % dimensions] += 1;
  }
  const length = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1;
  return vector.map((value) => value / length);
}

// The first line of passage [1] in the prompt built by promptBuilder.
const FIRST_PASSAGE = /\[1\] \(from "[^"]*"\)\n([^\n]+)/;

/** A short, deterministic "answer" quoting passage [1], streamed word by word like a real LLM. */
function mockAnswer(contents) {
  const prompt = contents.at(-1)?.parts[0]?.text ?? '';
  const quote = FIRST_PASSAGE.exec(prompt)?.[1]?.slice(0, 160) ?? 'I could not find that.';
  return `According to our information: ${quote} [1]`;
}

/** @returns {import('./provider.js').LLMProvider} */
export function createMockProvider({ EMBEDDING_DIM }) {
  return {
    name: 'mock',
    async embedTexts(texts) {
      return texts.map((text) => embedText(text, EMBEDDING_DIM));
    },
    async *streamChat({ contents, signal }) {
      for (const word of mockAnswer(contents).split(' ')) {
        if (signal?.aborted) return;
        yield `${word} `;
      }
    },
  };
}
