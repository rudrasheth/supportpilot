// The fixed widget palette (no free colour picker), mirroring the server's ACCENT_COLORS.
export const ACCENTS = [
  { value: 'signal', label: 'Signal' },
  { value: 'moss', label: 'Moss' },
  { value: 'ochre', label: 'Ochre' },
  { value: 'ink', label: 'Ink' },
  { value: 'oxblood', label: 'Oxblood' },
];

export const accentVar = (value) => `var(--${value})`;
