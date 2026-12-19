import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockFetchOnce, renderWithProviders } from '../test/renderWithProviders.jsx';
import { AccountPage } from './AccountPage.jsx';

const USER = { id: '1', name: 'Asha', email: 'asha@cafe.com' };

/** Answers /auth/me with the user, and everything else with `handler(path, init)`. */
function stubFetch(handler) {
  const fetchMock = vi.fn(async (url, init = {}) => {
    if (url === '/api/auth/me' && (init.method ?? 'GET') === 'GET') {
      return mockFetchOnce(200, { user: USER });
    }
    return handler(url, init);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderAccount() {
  return renderWithProviders(
    <Routes>
      <Route path="/account" element={<AccountPage />} />
      <Route path="/" element={<p>Landing</p>} />
    </Routes>,
    { route: '/account' },
  );
}

const calls = (fetchMock, method) =>
  fetchMock.mock.calls.filter(([, init]) => (init?.method ?? 'GET') === method);

describe('AccountPage', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('saves a new name', async () => {
    const fetchMock = stubFetch(async () =>
      mockFetchOnce(200, { user: { ...USER, name: 'Asha K' } }),
    );
    renderAccount();
    const user = userEvent.setup();

    const name = await screen.findByLabelText('Name');
    await user.clear(name);
    await user.type(name, 'Asha K');
    await user.click(screen.getByRole('button', { name: 'Save name' }));

    expect(await screen.findByText('Name saved.')).toBeInTheDocument();
    const [[url, init]] = calls(fetchMock, 'PATCH');
    expect(url).toBe('/api/auth/me');
    expect(JSON.parse(init.body)).toEqual({ name: 'Asha K' });
  });

  it('checks the new password before calling the server', async () => {
    const fetchMock = stubFetch(vi.fn());
    renderAccount();
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Current password'), 'old-password');
    await user.type(screen.getByLabelText('New password'), 'short');
    await user.click(screen.getByRole('button', { name: 'Change password' }));

    expect(screen.getByText('Use at least 8 characters')).toBeInTheDocument();
    expect(calls(fetchMock, 'POST')).toHaveLength(0);
  });

  it('deletes the account only after the second click, then leaves for the landing page', async () => {
    const fetchMock = stubFetch(async () => ({ ok: true, status: 204, json: async () => null }));
    renderAccount();
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Confirm with your password'), 'my-password');
    await user.click(screen.getByRole('button', { name: 'Delete my account' }));
    expect(calls(fetchMock, 'DELETE')).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: 'Click again to confirm' }));

    expect(await screen.findByText('Landing')).toBeInTheDocument();
    const [[url, init]] = calls(fetchMock, 'DELETE');
    expect(url).toBe('/api/auth/me');
    expect(JSON.parse(init.body)).toEqual({ password: 'my-password' });
  });
});
