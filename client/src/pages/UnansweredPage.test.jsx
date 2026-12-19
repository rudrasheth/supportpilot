import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockFetchOnce, renderWithProviders } from '../test/renderWithProviders.jsx';
import { UnansweredPage } from './UnansweredPage.jsx';

const BOT = { id: 'b1', name: 'Chai Bot' };
const QUESTION = {
  id: 'q1',
  question: 'Do you sell bicycles?',
  occurrences: 3,
  lastAskedAt: new Date().toISOString(),
  bestScore: 0.41,
  status: 'open',
};

describe('UnansweredPage', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('"Add as FAQ" sends the answer and confirms it was added to knowledge', async () => {
    const fetchMock = vi.fn(async (url, init = {}) => {
      if (init.method === 'PATCH') {
        return mockFetchOnce(200, {
          question: { ...QUESTION, status: 'resolved' },
          document: { id: 'd1', title: `FAQ: ${QUESTION.question}` },
        });
      }
      return mockFetchOnce(200, { questions: [QUESTION] });
    });
    vi.stubGlobal('fetch', fetchMock);
    renderWithProviders(
      <Routes>
        <Route element={<Outlet context={{ bot: BOT }} />}>
          <Route path="/bots/b1/unanswered" element={<UnansweredPage />} />
        </Route>
      </Routes>,
      { route: '/bots/b1/unanswered' },
    );
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Add as FAQ' }));
    await user.type(screen.getByLabelText('Answer'), 'No, only chai and snacks.');
    await user.click(screen.getByRole('button', { name: 'Save as FAQ' }));

    expect(
      await screen.findByText('Added to knowledge. The bot will answer this from now on.'),
    ).toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls.find(([, options]) => options?.method === 'PATCH');
    expect(url).toBe('/api/bots/b1/unanswered/q1');
    expect(JSON.parse(init.body)).toEqual({ answer: 'No, only chai and snacks.' });
  });
});
