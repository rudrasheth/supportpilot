import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { Bot } from '../../src/models/Bot.js';
import { Chunk } from '../../src/models/Chunk.js';
import { Document } from '../../src/models/Document.js';
import { User } from '../../src/models/User.js';
import { signSession } from '../../src/services/token.service.js';
import { signUpAgent } from '../helpers/auth.js';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db.js';

const app = createApp();

beforeAll(startTestDb);
afterEach(clearTestDb);
afterAll(stopTestDb);

const owner = { name: 'Asha', email: 'asha@cafe.com', password: 'correct-horse-battery' };

function sessionCookie(res) {
  return (res.headers['set-cookie'] ?? []).find((cookie) => cookie.startsWith('sp_session='));
}

function expectNoPasswordHash(body) {
  const serialised = JSON.stringify(body);
  expect(serialised).not.toMatch(/passwordHash/);
  expect(serialised).not.toMatch(/\$2[aby]\$/);
}

describe('POST /api/auth/signup', () => {
  it('creates the user and sets an httpOnly, SameSite=Lax session cookie', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ ...owner, email: 'Asha@Cafe.com' });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ id: expect.any(String), name: 'Asha' });
    expect(res.body.user.email).toBe('asha@cafe.com');
    expectNoPasswordHash(res.body);

    const cookie = sessionCookie(res);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);
    expect(cookie).toMatch(/Path=\//);
  });

  it('stores a bcrypt hash, never the password', async () => {
    await request(app).post('/api/auth/signup').send(owner);
    const stored = await User.findOne({ email: owner.email }).select('+passwordHash');

    expect(stored.passwordHash).toMatch(/^\$2[aby]\$/);
    expect(stored.passwordHash).not.toContain(owner.password);
  });

  it('returns 409 for an email that is already registered, ignoring case', async () => {
    await request(app).post('/api/auth/signup').send(owner);
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ ...owner, email: 'ASHA@cafe.com' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('returns 400 with per-field details for an invalid body', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: '', email: 'nope', password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.map((detail) => detail.path)).toEqual(
      expect.arrayContaining(['name', 'email', 'password']),
    );
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => request(app).post('/api/auth/signup').send(owner));

  it('logs in with the right password and sets the session cookie', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: owner.email, password: owner.password });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(owner.email);
    expect(sessionCookie(res)).toBeDefined();
    expectNoPasswordHash(res.body);
  });

  it('gives the same 401 for a wrong password and an unknown email', async () => {
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: owner.email, password: 'wrong-password' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@cafe.com', password: owner.password });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body).toEqual(wrongPassword.body);
    expect(sessionCookie(wrongPassword)).toBeUndefined();
  });
});

describe('GET /api/auth/me', () => {
  it('returns the logged-in user', async () => {
    const { agent, user } = await signUpAgent(app);
    const res = await agent.get('/api/auth/me');

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual(user);
    expectNoPasswordHash(res.body);
  });

  it('returns 401 without a session cookie', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns 401 for a tampered token or one signed with another secret', async () => {
    const { user } = await signUpAgent(app);
    const tampered = `${signSession({ id: user.id, tokenVersion: 0 })}x`;
    const forged = jwt.sign({}, 'a-different-secret-that-is-also-32-chars', { subject: user.id });

    for (const token of [tampered, forged]) {
      const res = await request(app).get('/api/auth/me').set('Cookie', `sp_session=${token}`);
      expect(res.status).toBe(401);
    }
  });

  it('returns 401 once the user no longer exists, even with a valid token', async () => {
    const { agent, user } = await signUpAgent(app);
    await User.deleteOne({ _id: user.id });

    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });
});

describe('POST /api/auth/logout', () => {
  it('clears the cookie so the session no longer works', async () => {
    const { agent } = await signUpAgent(app);
    const res = await agent.post('/api/auth/logout');

    expect(res.status).toBe(204);
    expect(sessionCookie(res)).toMatch(/Expires=Thu, 01 Jan 1970/);
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });
});

describe('session revocation', () => {
  it('logout also invalidates any copy of the old token', async () => {
    const signup = await request(app).post('/api/auth/signup').send(owner);
    const stolenCookie = sessionCookie(signup).split(';')[0];

    await request(app).post('/api/auth/logout').set('Cookie', stolenCookie);
    const res = await request(app).get('/api/auth/me').set('Cookie', stolenCookie);

    expect(res.status).toBe(401);
  });
});

describe('account', () => {
  it('PATCH /me renames the user', async () => {
    const { agent } = await signUpAgent(app);
    const res = await agent.patch('/api/auth/me').send({ name: '  Asha K  ' });

    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('Asha K');
    expect((await agent.get('/api/auth/me')).body.user.name).toBe('Asha K');
  });

  it('changing the password keeps this session, revokes others and switches the login', async () => {
    const { agent, credentials } = await signUpAgent(app, { email: 'asha@cafe.com' });
    const other = request.agent(app);
    await other
      .post('/api/auth/login')
      .send({ email: 'asha@cafe.com', password: credentials.password });

    const res = await agent
      .post('/api/auth/password')
      .send({ currentPassword: credentials.password, newPassword: 'new-horse-battery' });

    expect(res.status).toBe(200);
    expectNoPasswordHash(res.body);
    expect((await agent.get('/api/auth/me')).status).toBe(200);
    expect((await other.get('/api/auth/me')).status).toBe(401);

    const login = (password) =>
      request(app).post('/api/auth/login').send({ email: 'asha@cafe.com', password });
    expect((await login(credentials.password)).status).toBe(401);
    expect((await login('new-horse-battery')).status).toBe(200);
  });

  it('rejects a wrong current password as a field error, without ending the session', async () => {
    const { agent } = await signUpAgent(app);
    const res = await agent
      .post('/api/auth/password')
      .send({ currentPassword: 'not-my-password', newPassword: 'new-horse-battery' });

    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual([{ path: 'currentPassword', message: 'is incorrect' }]);
    expect((await agent.get('/api/auth/me')).status).toBe(200);
  });

  it('DELETE /me needs the password, then removes the user and everything they own', async () => {
    const { agent, credentials } = await signUpAgent(app);
    const bot = (await agent.post('/api/bots').send({ name: 'Chai Bot' })).body.bot;
    const paste = await agent
      .post(`/api/bots/${bot.id}/documents/text`)
      .send({ title: 'Hours', text: 'We open at 8am and close at 10pm every day. '.repeat(10) });
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const document = await Document.findById(paste.body.document.id);
      if (document?.status !== 'processing') break;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }

    const wrong = await agent.delete('/api/auth/me').send({ password: 'not-my-password' });
    expect(wrong.status).toBe(400);
    expect(await User.countDocuments()).toBe(1);

    const res = await agent.delete('/api/auth/me').send({ password: credentials.password });
    expect(res.status).toBe(204);
    expect(sessionCookie(res)).toMatch(/Expires=Thu, 01 Jan 1970/);
    expect(await User.countDocuments()).toBe(0);
    expect(await Bot.countDocuments()).toBe(0);
    expect(await Document.countDocuments()).toBe(0);
    expect(await Chunk.countDocuments()).toBe(0);
  });
});

// Last on purpose: once the limit is hit, every auth request from this IP is blocked.
describe('auth rate limit', () => {
  it('returns 429 after repeated failed logins', async () => {
    const statuses = [];
    for (let attempt = 0; attempt < 11; attempt += 1) {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nobody@cafe.com', password: 'guess' });
      statuses.push(res.status);
      if (res.status === 429) {
        expect(res.body.error.code).toBe('RATE_LIMITED');
        break;
      }
    }

    expect(statuses.at(-1)).toBe(429);
  });
});
