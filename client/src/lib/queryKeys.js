// One place for TanStack Query cache keys, so a mutation invalidates exactly what it changed.
export const queryKeys = {
  me: ['me'],
  bots: ['bots'],
  bot: (botId) => ['bots', botId],
  documents: (botId) => ['bots', botId, 'documents'],
  conversations: (botId, page) => ['bots', botId, 'conversations', page],
  transcript: (botId, conversationId) => ['bots', botId, 'transcript', conversationId],
  unanswered: (botId, status) => ['bots', botId, 'unanswered', status],
  handoffs: (botId) => ['bots', botId, 'handoffs'],
  feedback: (botId) => ['bots', botId, 'feedback'],
  stats: (botId, range) => ['bots', botId, 'stats', range],
};
