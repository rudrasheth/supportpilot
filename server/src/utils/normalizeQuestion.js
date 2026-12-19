/**
 * Reduces a question to a comparable form, so "Do you have PARKING??" and "do you have parking"
 * are logged as the same unanswered question.
 */
export function normalizeQuestion(question) {
  return question
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
