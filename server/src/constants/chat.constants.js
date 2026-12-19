export const MESSAGE_ROLES = ['user', 'assistant'];
export const FEEDBACK_RATINGS = ['up', 'down'];
export const UNANSWERED_STATUSES = ['open', 'resolved'];
export const HANDOFF_STATUSES = ['new', 'contacted'];

export const MAX_QUESTION_LENGTH = 500;
export const MAX_HANDOFF_MESSAGE_LENGTH = 2000;
// Older turns add tokens and cost without helping a support answer much.
export const HISTORY_LIMIT = 6;
export const RETRIEVAL_LIMIT = 5;

export const FALLBACK_ANSWER =
  "I'm not sure about that one, and I'd rather not guess. Leave your email and a person from the team will get back to you.";
