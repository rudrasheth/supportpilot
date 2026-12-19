import {
  buildDailySeries,
  dayKeys,
  rangeStart,
  summarise,
} from '../../src/services/analytics.service.js';

describe('rangeStart and dayKeys', () => {
  it('covers exactly N days ending today (UTC)', () => {
    const since = rangeStart(7, new Date('2026-12-19T15:30:00Z'));
    expect(since.toISOString()).toBe('2026-12-13T00:00:00.000Z');
    expect(dayKeys(since, 7)).toEqual([
      '2026-12-13',
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
    ]);
  });
});

describe('buildDailySeries', () => {
  it('fills days without activity with zeros and splits answered from unanswered', () => {
    const series = buildDailySeries(
      ['2026-12-18', '2026-12-19'],
      [{ _id: '2026-12-19', count: 3 }],
      [
        { _id: { day: '2026-12-19', answered: true }, count: 4 },
        { _id: { day: '2026-12-19', answered: false }, count: 1 },
      ],
    );

    expect(series).toEqual([
      { date: '2026-12-18', conversations: 0, answered: 0, unanswered: 0 },
      { date: '2026-12-19', conversations: 3, answered: 4, unanswered: 1 },
    ]);
  });
});

describe('summarise', () => {
  it('computes rates and average latency of answered replies', () => {
    const totals = summarise({
      daily: [{ date: 'd', conversations: 2, answered: 3, unanswered: 1 }],
      answerRows: [
        { _id: { day: 'd', answered: true }, count: 3, latencySum: 3000 },
        { _id: { day: 'd', answered: false }, count: 1, latencySum: 50 },
      ],
      feedbackRows: [
        { _id: 'up', count: 3 },
        { _id: 'down', count: 1 },
      ],
      handoffs: 2,
      openUnanswered: 5,
    });

    expect(totals).toEqual({
      conversations: 2,
      questions: 4,
      answered: 3,
      unanswered: 1,
      answerRate: 0.75,
      avgLatencyMs: 1000,
      ratings: { up: 3, down: 1, helpfulRate: 0.75 },
      handoffs: 2,
      openUnanswered: 5,
    });
  });

  it('reports null rates instead of 0% when there is no data', () => {
    const totals = summarise({
      daily: [],
      answerRows: [],
      feedbackRows: [],
      handoffs: 0,
      openUnanswered: 0,
    });
    expect(totals.answerRate).toBeNull();
    expect(totals.avgLatencyMs).toBeNull();
    expect(totals.ratings.helpfulRate).toBeNull();
  });
});
