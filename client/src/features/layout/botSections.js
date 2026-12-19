// The bot's pages, in sidebar order. The number is the "01 — OVERVIEW" section label.
export const BOT_SECTIONS = [
  { path: '', label: 'Overview' },
  { path: 'knowledge', label: 'Knowledge' },
  { path: 'playground', label: 'Playground' },
  { path: 'conversations', label: 'Conversations' },
  { path: 'unanswered', label: 'Unanswered' },
  { path: 'handoffs', label: 'Handoffs' },
  { path: 'install', label: 'Install' },
  { path: 'settings', label: 'Settings' },
].map((section, index) => ({ ...section, number: index + 1 }));

export function sectionNumber(path) {
  return BOT_SECTIONS.find((section) => section.path === path)?.number;
}
