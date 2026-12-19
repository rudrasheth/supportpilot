import request from 'supertest';
import { createApp } from '../../src/app.js';
import { FALLBACK_ANSWER } from '../../src/constants/chat.constants.js';
import { Conversation } from '../../src/models/Conversation.js';
import { Document } from '../../src/models/Document.js';
import { Feedback } from '../../src/models/Feedback.js';
import { Message } from '../../src/models/Message.js';
import { UnansweredQuestion } from '../../src/models/UnansweredQuestion.js';
import { createMockProvider } from '../../src/services/llm/mock.provider.js';
import { setLLMProvider } from '../../src/services/llm/provider.js';
import { ApiError } from '../../src/utils/ApiError.js';
import { signUpAgent } from '../helpers/auth.js';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db.js';
import { answerText, sendStreaming } from '../helpers/sse.js';

const app = createApp();
const SITE = 'https://chai.cafe';
const VISITOR = 'visitor_12345';
const MATCHING = 'What are the opening hours?';
const UNRELATED = 'Do you sell bicycles?';

beforeAll(startTestDb);
afterAll(stopTestDb);
afterEach(() => setLLMProvider(null));

let owner;
let bot;

async function waitUntilReady(documentId) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if ((await Document.findById(documentId))?.status === 'ready') return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error('Document never became ready');
}

async function addKnowledge(title, text) {
  const res = await owner.agent.post(`/api/bots/${bot.id}/documents/text`).send({ title, text });
  await waitUntilReady(res.body.document.id);
}

beforeEach(async () => {
  await clearTestDb();
  owner = await signUpAgent(app);
  const created = await owner.agent
    .post('/api/bots')
    .send({ name: 'Chai Bot', allowedDomains: [SITE] });
  bot = created.body.bot;
  await addKnowledge('Opening hours', 'Opening hours: the cafe opens at 8am every day.');
  await addKnowledge('Parking', 'Free parking is available behind the building.');
});

function askWidget(question, extra = {}, origin = SITE) {
  const req = request(app).post('/api/widget/chat');
  if (origin) req.set('Origin', origin);
  return sendStreaming(req.send({ siteKey: bot.siteKey, visitorId: VISITOR, question, ...extra }));
}

describe('widget chat', () => {
  it('streams sources, tokens and done for a question the documents cover', async () => {
    const { status, events } = await askWidget(MATCHING);

    expect(status).toBe(200);
    expect(events[0].event).toBe('sources');
    expect(events[0].data.sources[0]).toMatchObject({ number: 1, documentTitle: 'Opening hours' });
    expect(events.filter((e) => e.event === 'token').length).toBeGreaterThan(1);
    expect(answerText(events)).toContain('[1]');

    const done = events.at(-1);
    expect(done.event).toBe('done');
    expect(done.data).toMatchObject({ answered: true, handoff: false });

    const saved = await Message.findById(done.data.messageId);
    expect(saved).toMatchObject({ role: 'assistant', answered: true });
    expect(saved.sources[0].documentTitle).toBe('Opening hours');
    expect((await Conversation.findById(done.data.conversationId)).messageCount).toBe(2);
  });

  it('continues the same conversation when the widget sends its id', async () => {
    const first = await askWidget(MATCHING);
    const { conversationId } = first.events.at(-1).data;
    const second = await askWidget('Is there parking?', { conversationId });

    expect(second.events.at(-1).data.conversationId).toBe(conversationId);
    expect((await Conversation.findById(conversationId)).messageCount).toBe(4);
  });

  it('falls back without calling the LLM, logs the question and counts repeats', async () => {
    const llmCalls = [];
    const mock = createMockProvider({ EMBEDDING_DIM: 256 });
    setLLMProvider({
      ...mock,
      streamChat: (chatRequest) => {
        llmCalls.push(chatRequest);
        return mock.streamChat(chatRequest);
      },
    });

    const { events } = await askWidget(UNRELATED);
    await askWidget('do you SELL bicycles');

    expect(answerText(events)).toBe(FALLBACK_ANSWER);
    expect(events.at(-1).data).toMatchObject({ answered: false, handoff: true });
    expect(llmCalls).toHaveLength(0);

    const logged = await UnansweredQuestion.find({ bot: bot.id });
    expect(logged).toHaveLength(1);
    expect(logged[0]).toMatchObject({ question: UNRELATED, occurrences: 2, status: 'open' });
  });

  it('returns 502 (and starts no conversation) when the LLM fails', async () => {
    setLLMProvider({
      ...createMockProvider({ EMBEDDING_DIM: 256 }),
      // eslint-disable-next-line require-yield
      async *streamChat() {
        throw ApiError.badGateway();
      },
    });

    const { status, json } = await askWidget(MATCHING);

    expect(status).toBe(502);
    expect(json.error.code).toBe('UPSTREAM_ERROR');
    expect(await Conversation.countDocuments()).toBe(0);
  });

  it('refuses a site that is not allowed, a missing Origin and an unknown key', async () => {
    expect((await askWidget(MATCHING, {}, 'https://copycat.example')).status).toBe(403);
    expect((await askWidget(MATCHING, {}, null)).status).toBe(403);
    expect((await askWidget(MATCHING, { siteKey: `sp_${'x'.repeat(32)}` })).status).toBe(404);
  });

  it('returns 400 with details for an invalid body', async () => {
    const { status, json } = await askWidget('x'.repeat(501), { visitorId: 'no spaces!' });

    expect(status).toBe(400);
    expect(json.error.details.map((d) => d.path)).toEqual(
      expect.arrayContaining(['question', 'visitorId']),
    );
  });
});

describe('widget config, feedback and handoff', () => {
  it('serves only public config and answers preflights from any site', async () => {
    const res = await request(app).get(`/api/widget/config/${bot.siteKey}`).set('Origin', SITE);
    const preflight = await request(app)
      .options('/api/widget/chat')
      .set('Origin', 'https://anywhere.example')
      .set('Access-Control-Request-Method', 'POST');

    expect(res.body).toEqual({
      bot: { name: 'Chai Bot', greeting: expect.any(String), accentColor: 'signal' },
    });
    expect(preflight.status).toBe(204);
    expect(preflight.headers['access-control-allow-origin']).toBe('*');
  });

  it('records one rating per answer, replacing an earlier one', async () => {
    const { messageId } = (await askWidget(MATCHING)).events.at(-1).data;
    const rate = (rating) =>
      request(app)
        .post('/api/widget/feedback')
        .set('Origin', SITE)
        .send({ siteKey: bot.siteKey, messageId, rating });

    expect((await rate('down')).status).toBe(200);
    expect((await rate('up')).status).toBe(200);

    const stored = await Feedback.find({ message: messageId });
    expect(stored).toHaveLength(1);
    expect(stored[0].rating).toBe('up');
  });

  it("refuses feedback on another bot's message", async () => {
    const { messageId } = (await askWidget(MATCHING)).events.at(-1).data;
    const other = await owner.agent
      .post('/api/bots')
      .send({ name: 'Other', allowedDomains: [SITE] });
    const otherBot = other.body.bot;

    const res = await request(app)
      .post('/api/widget/feedback')
      .set('Origin', SITE)
      .send({ siteKey: otherBot.siteKey, messageId, rating: 'down' });

    expect(res.status).toBe(404);
  });

  it('accepts a handoff request that the owner then sees and updates', async () => {
    const created = await request(app)
      .post('/api/widget/handoff')
      .set('Origin', SITE)
      .send({ siteKey: bot.siteKey, email: 'Guest@Mail.com', message: 'Call me back please' });
    expect(created.status).toBe(201);

    const inbox = await owner.agent.get(`/api/bots/${bot.id}/handoffs`);
    expect(inbox.body.handoffs[0]).toMatchObject({ email: 'guest@mail.com', status: 'new' });

    const updated = await owner.agent
      .patch(`/api/bots/${bot.id}/handoffs/${created.body.handoff.id}`)
      .send({ status: 'contacted' });
    expect(updated.body.handoff.status).toBe('contacted');
  });
});

describe('playground', () => {
  it('answers the owner without saving anything', async () => {
    const { status, events } = await sendStreaming(
      owner.agent.post(`/api/bots/${bot.id}/playground/chat`).send({ question: MATCHING }),
    );

    expect(status).toBe(200);
    expect(events.at(-1).data.answered).toBe(true);
    expect(await Conversation.countDocuments()).toBe(0);
  });

  it("is 404 for another user's bot", async () => {
    const intruder = await signUpAgent(app);
    const res = await intruder.agent
      .post(`/api/bots/${bot.id}/playground/chat`)
      .send({ question: MATCHING });

    expect(res.status).toBe(404);
  });
});

describe('owner inbox', () => {
  it('lists conversations and shows a full transcript', async () => {
    const { conversationId } = (await askWidget(MATCHING)).events.at(-1).data;

    const list = await owner.agent.get(`/api/bots/${bot.id}/conversations`);
    const transcript = await owner.agent.get(`/api/bots/${bot.id}/conversations/${conversationId}`);

    expect(list.body).toMatchObject({ total: 1, page: 1 });
    expect(transcript.body.messages.map((m) => m.role)).toEqual(['user', 'assistant']);
  });

  it('"add as FAQ" resolves the question and creates a knowledge document', async () => {
    await askWidget(UNRELATED);
    const { questions } = (await owner.agent.get(`/api/bots/${bot.id}/unanswered`)).body;

    const res = await owner.agent
      .patch(`/api/bots/${bot.id}/unanswered/${questions[0].id}`)
      .send({ answer: 'No, we only sell chai and snacks.' });

    expect(res.status).toBe(200);
    expect(res.body.question.status).toBe('resolved');
    expect(res.body.document.title).toBe(`FAQ: ${UNRELATED}`);
  });

  it('deleting the bot removes its conversations, messages and unanswered questions', async () => {
    await askWidget(MATCHING);
    await askWidget(UNRELATED);
    await owner.agent.delete(`/api/bots/${bot.id}`);

    expect(await Conversation.countDocuments()).toBe(0);
    expect(await Message.countDocuments()).toBe(0);
    expect(await UnansweredQuestion.countDocuments()).toBe(0);
  });
});

// Last: it uses up this file's rate-limit budget for the widget.
describe('widget rate limit', () => {
  it('returns 429 after 20 chat messages in a minute from one visitor', async () => {
    const statuses = [];
    for (let i = 0; i < 21; i += 1) {
      const res = await request(app)
        .post('/api/widget/chat')
        .set('Origin', SITE)
        .send({ siteKey: bot.siteKey, visitorId: VISITOR, question: '' });
      statuses.push(res.status);
    }

    expect(statuses.slice(0, 20).every((status) => status === 400)).toBe(true);
    expect(statuses[20]).toBe(429);
  });
});
