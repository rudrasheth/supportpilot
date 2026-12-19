/**
 * The "don't make things up" gate. If even the best-matching chunk scores below the bot's
 * threshold, the knowledge base most likely doesn't cover the question, so the LLM is not asked at
 * all: a model given weak context tends to answer anyway.
 * @param {{ score: number }[]} results retrieval results, best first
 * @param {number} threshold 0–1, the bot's confidenceThreshold
 */
export function decideAnswer(results, threshold) {
  const topScore = results[0]?.score ?? 0;
  return { answerable: topScore >= threshold, topScore };
}
