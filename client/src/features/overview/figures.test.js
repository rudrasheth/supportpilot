import { describe, expect, it } from 'vitest';
import { formatDay, formatPercent, formatSeconds, toFigures } from './figures.js';

const totals = {
  conversations: 1234,
  questions: 8,
  answered: 6,
  unanswered: 2,
  answerRate: 0.75,
  avgLatencyMs: 1840,
  ratings: { up: 3, down: 1, helpfulRate: 0.75 },
  handoffs: 1,
  openUnanswered: 4,
};

describe('toFigures', () => {
  it('turns stats totals into labelled figures', () => {
    const figures = Object.fromEntries(toFigures(totals).map((f) => [f.label, f]));

    expect(figures['Answer rate']).toMatchObject({ value: '75%', note: '6 of 8 questions' });
    expect(figures['Rated helpful']).toMatchObject({ value: '75%', note: '4 ratings' });
    expect(figures['Open gaps'].value).toBe('4');
    expect(figures['Avg. answer time'].value).toBe('1.8s');
  });

  it('shows a dash instead of 0% when there is nothing to measure', () => {
    const empty = toFigures({
      ...totals,
      answerRate: null,
      avgLatencyMs: null,
      ratings: { up: 0, down: 0, helpfulRate: null },
    });
    const values = Object.fromEntries(empty.map((f) => [f.label, f.value]));

    expect(values['Answer rate']).toBe('—');
    expect(values['Rated helpful']).toBe('—');
    expect(values['Avg. answer time']).toBe('—');
  });
});

describe('formatters', () => {
  it('rounds percentages and seconds sensibly', () => {
    expect(formatPercent(0.666)).toBe('67%');
    expect(formatSeconds(12_400)).toBe('12s');
  });

  it('labels server (UTC) days without shifting them a day in other time zones', () => {
    expect(formatDay('2026-12-01')).toMatch(/1/);
    expect(formatDay('2026-12-01')).not.toMatch(/30/);
  });
});
