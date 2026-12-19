import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { startTestDb, stopTestDb } from '../helpers/db.js';

let fixtureDir;
let fixtureFile;

beforeAll(async () => {
  // The app's models are compiled on import; connecting keeps Mongoose from buffering forever.
  await startTestDb();
  fixtureDir = await mkdtemp(path.join(tmpdir(), 'sp-widget-'));
  fixtureFile = path.join(fixtureDir, 'widget.js');
  await writeFile(fixtureFile, 'console.log("widget");');
});

afterAll(async () => {
  await rm(fixtureDir, { recursive: true, force: true });
  await stopTestDb();
});

describe('GET /widget.js', () => {
  it('serves the script so other sites can load it', async () => {
    const res = await request(createApp({ widgetScriptPath: fixtureFile })).get('/widget.js');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/javascript/);
    // helmet's default (same-origin) would make browsers refuse it on customer sites.
    expect(res.headers['cross-origin-resource-policy']).toBe('cross-origin');
    expect(res.headers['cache-control']).toBe('public, max-age=300');
    expect(res.text).toContain('widget');
  });

  it('explains a missing build instead of failing obscurely', async () => {
    const app = createApp({ widgetScriptPath: path.join(fixtureDir, 'missing.js') });
    const res = await request(app).get('/widget.js');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('WIDGET_NOT_BUILT');
  });
});
