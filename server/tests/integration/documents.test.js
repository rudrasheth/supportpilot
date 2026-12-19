import request from 'supertest';
import { createApp } from '../../src/app.js';
import { MAX_UPLOAD_BYTES } from '../../src/constants/document.constants.js';
import { Chunk } from '../../src/models/Chunk.js';
import { Document } from '../../src/models/Document.js';
import { setLLMProvider } from '../../src/services/llm/provider.js';
import { ApiError } from '../../src/utils/ApiError.js';
import { signUpAgent } from '../helpers/auth.js';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db.js';

const app = createApp();

beforeAll(startTestDb);
afterAll(stopTestDb);
afterEach(() => setLLMProvider(null));

const faqParagraph = (i) =>
  `Question ${i}: the café opens at ${i + 7}am and serves masala chai all day long. `.repeat(3);
const FAQ = Array.from({ length: 8 }, (_, i) => faqParagraph(i)).join('\n\n');

let owner;
let bot;

beforeEach(async () => {
  await clearTestDb();
  owner = await signUpAgent(app);
  bot = (await owner.agent.post('/api/bots').send({ name: 'Chai Bot' })).body.bot;
});

const documentsUrl = () => `/api/bots/${bot.id}/documents`;

// Ingestion finishes after the response; poll the stored status like the dashboard does.
async function waitForProcessing(documentId) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const document = await Document.findById(documentId);
    if (document?.status !== 'processing') return document;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error('Document is still processing');
}

async function pasteFaq() {
  const res = await owner.agent.post(`${documentsUrl()}/text`).send({ title: 'FAQ', text: FAQ });
  expect(res.status).toBe(202);
  return waitForProcessing(res.body.document.id);
}

describe('adding knowledge', () => {
  it('ingests pasted text: processing → ready, with embedded chunks', async () => {
    const res = await owner.agent.post(`${documentsUrl()}/text`).send({ title: 'FAQ', text: FAQ });
    expect(res.body.document.status).toBe('processing');

    const document = await waitForProcessing(res.body.document.id);
    const chunks = await Chunk.find({ document: document._id });

    expect(document.status).toBe('ready');
    expect(document.chunkCount).toBeGreaterThan(1);
    expect(chunks).toHaveLength(document.chunkCount);
    expect(chunks[0].embedding).toHaveLength(256);
  });

  it('ingests an uploaded .txt file, titled after the file by default', async () => {
    const res = await owner.agent
      .post(documentsUrl())
      .attach('file', Buffer.from(FAQ), 'opening-hours.txt');

    expect(res.status).toBe(202);
    expect(res.body.document).toMatchObject({ title: 'opening-hours.txt', sourceType: 'text' });
    expect((await waitForProcessing(res.body.document.id)).status).toBe('ready');
  });

  it('rejects unsupported, missing and oversized files', async () => {
    const exe = await owner.agent.post(documentsUrl()).attach('file', Buffer.from('MZ'), 'app.exe');
    const missing = await owner.agent.post(documentsUrl()).field('title', 'Nothing');
    const huge = await owner.agent
      .post(documentsUrl())
      .attach('file', Buffer.alloc(MAX_UPLOAD_BYTES + 1, 'a'), 'huge.txt');

    expect(exe.status).toBe(400);
    expect(exe.body.error.code).toBe('UNSUPPORTED_FILE');
    expect(missing.status).toBe(400);
    expect(huge.status).toBe(413);
  });

  it('marks the document failed, with a reason and no chunks, when embedding fails', async () => {
    setLLMProvider({
      name: 'failing',
      embedTexts: async () => {
        throw ApiError.badGateway('Could not create embeddings right now. Please try again.');
      },
    });

    const document = await pasteFaq();

    expect(document.status).toBe('failed');
    expect(document.error).toMatch(/Could not create embeddings/);
    expect(await Chunk.countDocuments({ document: document._id })).toBe(0);
  });
});

describe('listing and deleting knowledge', () => {
  it('lists the bot documents', async () => {
    await pasteFaq();
    const res = await owner.agent.get(documentsUrl());

    expect(res.status).toBe(200);
    expect(res.body.documents.map((document) => document.title)).toEqual(['FAQ']);
  });

  it('deleting a document deletes its chunks', async () => {
    const document = await pasteFaq();
    const res = await owner.agent.delete(`${documentsUrl()}/${document.id}`);

    expect(res.status).toBe(204);
    expect(await Document.findById(document.id)).toBeNull();
    expect(await Chunk.countDocuments({ document: document._id })).toBe(0);
  });

  it('deleting the bot deletes all its documents and chunks', async () => {
    await pasteFaq();
    await owner.agent.delete(`/api/bots/${bot.id}`);

    expect(await Document.countDocuments({ bot: bot.id })).toBe(0);
    expect(await Chunk.countDocuments({ bot: bot.id })).toBe(0);
  });
});

describe('access control', () => {
  it("gives another user 404 on this bot's documents", async () => {
    const intruder = await signUpAgent(app);

    expect((await intruder.agent.get(documentsUrl())).status).toBe(404);
    const paste = await intruder.agent
      .post(`${documentsUrl()}/text`)
      .send({ title: 'x', text: 'y' });
    expect(paste.status).toBe(404);
  });

  it('refuses state-changing requests from a foreign Origin (CSRF guard)', async () => {
    const res = await owner.agent
      .post(`${documentsUrl()}/text`)
      .set('Origin', 'https://evil.example')
      .send({ title: 'x', text: 'y' });

    expect(res.status).toBe(403);
  });

  it('requires login', async () => {
    expect((await request(app).get(documentsUrl())).status).toBe(401);
  });
});
