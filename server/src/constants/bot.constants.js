// Kept apart from the Bot model so validators (and their unit tests) can use these without
// compiling a Mongoose model, which would queue index creation on a connection that isn't there.

// A fixed palette (Switchboard design system) rather than a free colour picker, so every widget
// stays on-brand and readable.
export const ACCENT_COLORS = ['signal', 'moss', 'ochre', 'ink', 'oxblood'];
export const DEFAULT_ACCENT_COLOR = 'signal';
export const DEFAULT_GREETING = 'Hi! Ask me anything about us.';
// Retrieval scores below this mean "not sure": the bot says so instead of guessing.
export const DEFAULT_CONFIDENCE_THRESHOLD = 0.72;
