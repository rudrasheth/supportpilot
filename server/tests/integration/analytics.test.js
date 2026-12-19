import request from 'supertest';
import { createApp } from '../../src/app.js';
import { Document } from '../../src/models/Document.js';
import { signUpAgent } from '../helpers/auth.js';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db.js';
import { sendStreaming } from '../helpers/sse.js';

const app = createApp();
const SITE = 'https://chai.cafe';

beforeAll(startTestDb);
afterAll(stopTestDb);

let owner;
let bot;

async function waitUntilReady(documentId) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if ((await Document.findById(documentId))?.status === 'ready') return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error('Document never became ready');
}

function askWidget(question) {
  return sendStreaming(
    request(app)
      .post('/api/widget/chat')
      .set('Origin', SITE)
      .send({ siteKey: bot.siteKey, visitorId: 'visitor_12345', question }),
  );
}

beforeEach(async () => {
  await clearTestDb();
  owner = await signUpAgent(app);
  const created = await owner.agent
    .post('/api/bots')
    .send({ name: 'Chai Bot', allowedDomains: [SITE] });
  bot = created.body.bot;
  const doc = await owner.agent
    .post(`/api/bots/${bot.id}/documents/text`)
    .send({ title: 'Hours', text: 'Opening hours: the cafe opens at 8am every day.' });
  await waitUntilReady(doc.body.document.id);
});

describe('GET /api/bots/:botId/stats', () => {
  it('summarises answers, gaps, ratings and handoffs with a zero-filled daily series', async () => {
    const answered = await askWidget('What are the opening hours?');
    await askWidget('Do you sell bicycles?');
    await request(app)
      .post('/api/widget/feedback')
      .set('Origin', SITE)
      .send({
        siteKey: bot.siteKey,
        messageId: answered.events.at(-1).data.messageId,
        rating: 'up',
      });
    await request(app)
      .post('/api/widget/handoff')
      .set('Origin', SITE)
      .send({ siteKey: bot.siteKey, email: 'guest@mail.com', message: 'Call me' });

    const res = await owner.agent.get(`/api/bots/${bot.id}/stats?range=7d`);

    expect(res.status).toBe(200);
    // Two conversations: the test sends no conversationId, so each question starts a new one.
    expect(res.body.totals).toMatchObject({
      conversations: 2,
      questions: 2,
      answered: 1,
      unanswered: 1,
      answerRate: 0.5,
      ratings: { up: 1, down: 0, helpfulRate: 1 },
      handoffs: 1,
      openUnanswered: 1,
    });
    expect(res.body.totals.avgLatencyMs).toEqual(expect.any(Number));
    expect(res.body.daily).toHaveLength(7);
    expect(res.body.daily.at(-1)).toMatchObject({ conversations: 2, answered: 1, unanswered: 1 });
    expect(res.body.topUnanswered[0]).toMatchObject({ question: 'Do you sell bicycles?' });
  });

  it('supports 30 days, defaults to 7, and rejects other ranges', async () => {
    expect((await owner.agent.get(`/api/bots/${bot.id}/stats?range=30d`)).body.daily).toHaveLength(
      30,
    );
    expect((await owner.agent.get(`/api/bots/${bot.id}/stats`)).body.range).toBe('7d');
    expect((await owner.agent.get(`/api/bots/${bot.id}/stats?range=1y`)).status).toBe(400);
  });

  it("is 404 for another user's bot", async () => {
    const intruder = await signUpAgent(app);
    expect((await intruder.agent.get(`/api/bots/${bot.id}/stats`)).status).toBe(404);
  });
});
