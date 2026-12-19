import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { signUpAgent } from '../helpers/auth.js';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db.js';

const app = createApp();

beforeAll(startTestDb);
afterAll(stopTestDb);

let ownerA;
let ownerB;

beforeEach(async () => {
  await clearTestDb();
  ownerA = await signUpAgent(app);
  ownerB = await signUpAgent(app);
});

async function createBot(owner, body = { name: 'Chai Bot' }) {
  const res = await owner.agent.post('/api/bots').send(body);
  expect(res.status).toBe(201);
  return res.body.bot;
}

describe('creating bots', () => {
  it('creates a bot with defaults, an owner and a site key', async () => {
    const bot = await createBot(ownerA);

    expect(bot).toMatchObject({
      id: expect.any(String),
      name: 'Chai Bot',
      owner: ownerA.user.id,
      greeting: expect.any(String),
      confidenceThreshold: 0.72,
      accentColor: 'signal',
      allowedDomains: [],
    });
    expect(bot.siteKey).toMatch(/^sp_[A-Za-z0-9_-]{32}$/);
  });

  it('stores allowed domains as normalised, unique hostnames', async () => {
    const bot = await createBot(ownerA, {
      name: 'Chai Bot',
      allowedDomains: ['https://Chai.cafe/menu', 'chai.cafe', 'localhost:5173'],
    });
    expect(bot.allowedDomains).toEqual(['chai.cafe', 'localhost']);
  });

  it('ignores owner and siteKey sent by the client', async () => {
    const bot = await createBot(ownerA, {
      name: 'Sneaky',
      owner: ownerB.user.id,
      siteKey: 'sp_chosen-by-client',
    });

    expect(bot.owner).toBe(ownerA.user.id);
    expect(bot.siteKey).not.toBe('sp_chosen-by-client');
  });

  it('returns 400 with details for an invalid bot', async () => {
    const res = await ownerA.agent
      .post('/api/bots')
      .send({ accentColor: 'purple', allowedDomains: ['not a domain'] });

    expect(res.status).toBe(400);
    expect(res.body.error.details.map((detail) => detail.path)).toEqual(
      expect.arrayContaining(['name', 'accentColor', 'allowedDomains.0']),
    );
  });

  it('requires a logged-in user', async () => {
    const res = await request(app).post('/api/bots').send({ name: 'Anon' });
    expect(res.status).toBe(401);
  });
});

describe('reading bots', () => {
  it("lists only the caller's bots, newest first", async () => {
    await createBot(ownerA, { name: 'First' });
    await createBot(ownerA, { name: 'Second' });
    await createBot(ownerB, { name: 'Not yours' });

    const res = await ownerA.agent.get('/api/bots');

    expect(res.status).toBe(200);
    expect(res.body.bots.map((bot) => bot.name)).toEqual(['Second', 'First']);
  });

  it('gets a single owned bot', async () => {
    const bot = await createBot(ownerA);
    const res = await ownerA.agent.get(`/api/bots/${bot.id}`);

    expect(res.status).toBe(200);
    expect(res.body.bot).toEqual(bot);
  });

  it('returns 400 for a malformed id and 404 for an id that does not exist', async () => {
    const malformed = await ownerA.agent.get('/api/bots/not-an-id');
    const missing = await ownerA.agent.get(`/api/bots/${new mongoose.Types.ObjectId()}`);

    expect(malformed.status).toBe(400);
    expect(malformed.body.error.details[0].path).toBe('botId');
    expect(missing.status).toBe(404);
  });
});

describe('changing bots', () => {
  it('updates allowed fields', async () => {
    const bot = await createBot(ownerA);
    const res = await ownerA.agent
      .patch(`/api/bots/${bot.id}`)
      .send({ greeting: 'Namaste! Ask about our chai.', accentColor: 'moss' });

    expect(res.status).toBe(200);
    expect(res.body.bot).toMatchObject({
      greeting: 'Namaste! Ask about our chai.',
      accentColor: 'moss',
    });
  });

  it('rejects an empty update', async () => {
    const bot = await createBot(ownerA);
    const res = await ownerA.agent.patch(`/api/bots/${bot.id}`).send({});

    expect(res.status).toBe(400);
  });

  it('rotates the site key', async () => {
    const bot = await createBot(ownerA);
    const res = await ownerA.agent.post(`/api/bots/${bot.id}/rotate-key`);

    expect(res.status).toBe(200);
    expect(res.body.bot.siteKey).toMatch(/^sp_/);
    expect(res.body.bot.siteKey).not.toBe(bot.siteKey);
  });

  it('deletes a bot', async () => {
    const bot = await createBot(ownerA);

    expect((await ownerA.agent.delete(`/api/bots/${bot.id}`)).status).toBe(204);
    expect((await ownerA.agent.get(`/api/bots/${bot.id}`)).status).toBe(404);
  });
});

describe('ownership', () => {
  it.each([
    ['GET', (agent, id) => agent.get(`/api/bots/${id}`)],
    ['PATCH', (agent, id) => agent.patch(`/api/bots/${id}`).send({ name: 'Hijacked' })],
    ['DELETE', (agent, id) => agent.delete(`/api/bots/${id}`)],
    ['rotate-key', (agent, id) => agent.post(`/api/bots/${id}/rotate-key`)],
  ])("user B gets 404 on user A's bot for %s and the bot is unchanged", async (_label, call) => {
    const bot = await createBot(ownerA);

    const res = await call(ownerB.agent, bot.id);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');

    const after = await ownerA.agent.get(`/api/bots/${bot.id}`);
    expect(after.body.bot).toEqual(bot);
  });
});
