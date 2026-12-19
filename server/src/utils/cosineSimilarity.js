/** Cosine of the angle between two vectors: 1 = same direction, 0 = unrelated, -1 = opposite. */
export function cosineSimilarity(a, b) {
  if (a.length !== b.length) {
    throw new Error(`Vector length mismatch: ${a.length} vs ${b.length}`);
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / Math.sqrt(normA * normB);
}

/**
 * Atlas $vectorSearch reports cosine matches as (1 + cosine) / 2, i.e. on a 0–1 scale. The local
 * retriever uses the same scale, so one confidence threshold means the same thing for both.
 */
export function toVectorSearchScore(cosine) {
  return (1 + cosine) / 2;
}
