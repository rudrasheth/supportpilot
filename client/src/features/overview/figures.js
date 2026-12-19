import { formatNumber } from '../../lib/format.js';

const NO_DATA = '—';

export const formatPercent = (rate) => (rate === null ? NO_DATA : `${Math.round(rate * 100)}%`);

export function formatSeconds(ms) {
  if (ms === null) return NO_DATA;
  return `${(ms / 1000).toFixed(ms < 10_000 ? 1 : 0)}s`;
}

/**
 * The newspaper "figures" strip for the Overview, from GET /stats totals. Rates with nothing
 * behind them show "—" rather than a misleading 0%.
 */
export function toFigures(totals) {
  const { ratings } = totals;
  return [
    { label: 'Conversations', value: formatNumber(totals.conversations) },
    {
      label: 'Answer rate',
      value: formatPercent(totals.answerRate),
      note: `${formatNumber(totals.answered)} of ${formatNumber(totals.questions)} questions`,
    },
    {
      label: 'Open gaps',
      value: formatNumber(totals.openUnanswered),
      note: 'Unanswered, waiting for you',
    },
    {
      label: 'Rated helpful',
      value: formatPercent(ratings.helpfulRate),
      note: `${formatNumber(ratings.up + ratings.down)} ratings`,
    },
    { label: 'Avg. answer time', value: formatSeconds(totals.avgLatencyMs) },
  ];
}

const dayFormat = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

/** '2026-12-19' → 'Dec 19'. The server buckets days in UTC, so they're labelled in UTC too. */
export const formatDay = (isoDate) => dayFormat.format(new Date(`${isoDate}T00:00:00Z`));
