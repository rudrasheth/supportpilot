import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockFetchOnce, renderWithProviders } from '../test/renderWithProviders.jsx';
import { LoginPage } from './LoginPage.jsx';

function renderLogin() {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/bots" element={<p>Your bots</p>} />
    </Routes>,
    { route: '/login' },
  );
}

async function fillAndSubmit({ email, password }) {
  const user = userEvent.setup();
  if (email) await user.type(screen.getByLabelText('Email'), email);
  if (password) await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Log in' }));
}

describe('LoginPage', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('shows field errors without calling the server when the form is incomplete', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    renderLogin();

    await fillAndSubmit({ email: 'not-an-email' });

    expect(screen.getByText('Enter a valid email')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows the server's message when the credentials are wrong", async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        mockFetchOnce(401, {
          error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' },
        }),
      ),
    );
    renderLogin();

    await fillAndSubmit({ email: 'asha@cafe.com', password: 'wrong-password' });

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('goes to the bots list after a successful login', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => mockFetchOnce(200, { user: { id: '1', email: 'asha@cafe.com' } })),
    );
    renderLogin();

    await fillAndSubmit({ email: 'Asha@Cafe.com', password: 'correct-horse' });

    expect(await screen.findByText('Your bots')).toBeInTheDocument();
    const [, init] = fetch.mock.calls[0];
    expect(JSON.parse(init.body)).toEqual({ email: 'asha@cafe.com', password: 'correct-horse' });
  });
});
