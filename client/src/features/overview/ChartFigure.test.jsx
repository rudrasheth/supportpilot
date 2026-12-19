import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ChartFigure, Legend } from './ChartFigure.jsx';

const rows = [
  { date: '2026-12-18', answered: 3, unanswered: 1 },
  { date: '2026-12-19', answered: 5, unanswered: 0 },
];

function renderFigure() {
  return render(
    <ChartFigure
      title="Questions per day"
      summary="Over 2 days: 8 answered, 1 not answered."
      legend={<Legend items={[{ label: 'Answered', color: 'black', value: '8' }]} />}
      columns={[
        { key: 'date', header: 'Day' },
        { key: 'answered', header: 'Answered' },
      ]}
      rows={rows}
    >
      <svg />
    </ChartFigure>,
  );
}

describe('ChartFigure', () => {
  it('names the figure and summarises the chart for screen readers', () => {
    renderFigure();

    expect(screen.getByRole('figure', { name: 'Questions per day' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /8 answered, 1 not answered/ })).toBeInTheDocument();
  });

  it('labels series in text, not colour alone', () => {
    renderFigure();
    expect(screen.getByText('Answered', { selector: 'li' })).toHaveTextContent('Answered8');
  });

  it('offers the same numbers as a table', async () => {
    renderFigure();

    await userEvent.click(screen.getByText('Show as table'));
    const table = screen.getByRole('table', { name: 'Questions per day' });
    expect(within(table).getAllByRole('row')).toHaveLength(3);
    expect(within(table).getByText('2026-12-19')).toBeInTheDocument();
  });
});
