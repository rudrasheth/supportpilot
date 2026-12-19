import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApi } from './api.js';
import { renderAnswer } from './dom.js';
import { createSseParser } from './sse.js';
import { createWidget } from './widget.js';

const BOT = { name: 'Chai Bot', greeting: 'Hi! Ask me anything.', accentColor: 'moss' };

function mountWidget(api) {
  const host = document.createElement('div');
  document.body.append(host);
  const root = host.attachShadow({ mode: 'open' });
  const visitor = {
    visitorId: 'v_test12345',
    getConversationId: vi.fn(() => 'conv-1'),
    setConversationId: vi.fn(),
  };
  const widget = createWidget({ root, host, bot: BOT, api, visitor });
  return { host, root, visitor, widget };
}

/** A fake api.ask that replays SSE events. */
function replaying(events) {
  return vi.fn(async (_body, { onEvent }) => {
    for (const event of events) onEvent(event);
  });
}

async function askQuestion(root, question) {
  const input = root.querySelector('textarea');
  input.value = question;
  root.querySelector('.composer').dispatchEvent(new Event('submit', { cancelable: true }));
  await new Promise((resolve) => setTimeout(resolve, 0));
}

beforeEach(() => {
  document.body.replaceChildren();
});

describe('renderAnswer', () => {
  it('turns [n] into superscript footnote links', () => {
    const container = document.createElement('p');
    container.append(...renderAnswer('Open at 9am [1].', 'src'));

    const link = container.querySelector('sup a');
    expect(link.textContent).toBe('[1]');
    expect(link.getAttribute('href')).toBe('#src-1');
    expect(link.getAttribute('aria-label')).toBe('Source 1');
  });

  it('keeps HTML in an answer as plain text', () => {
    const container = document.createElement('p');
    container.append(...renderAnswer('<img src=x onerror="alert(1)">', 'src'));

    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toBe('<img src=x onerror="alert(1)">');
  });
});

describe('createSseParser', () => {
  it('handles events split across chunks', () => {
    const parse = createSseParser();
    expect(parse('event: token\ndata: {"te')).toEqual([]);
    expect(parse('xt":"Hi"}\n\n')).toEqual([{ event: 'token', data: { text: 'Hi' } }]);
  });
});

describe('launcher and panel', () => {
  it('opens on ASK, focuses the input, and closes on Escape back to the launcher', () => {
    const { root, host, widget } = mountWidget({ ask: vi.fn() });

    expect(host.dataset.accent).toBe('moss');
    expect(widget.launcher.textContent).toBe('ASK');
    expect(widget.panel.hidden).toBe(true);

    widget.launcher.click();
    expect(widget.panel.hidden).toBe(false);
    expect(widget.launcher.getAttribute('aria-expanded')).toBe('true');
    expect(root.activeElement).toBe(root.querySelector('textarea'));
    expect(root.querySelector('.title').textContent).toBe('Line open · Chai Bot');

    widget.panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(widget.panel.hidden).toBe(true);
    expect(root.activeElement).toBe(widget.launcher);
  });

  it('shows the greeting as the first message', () => {
    const { root } = mountWidget({ ask: vi.fn() });
    expect(root.querySelector('.log .msg.bot').textContent).toBe(BOT.greeting);
  });
});

describe('answers', () => {
  it('streams tokens, then shows footnotes, sources and rating buttons', async () => {
    const api = {
      ask: replaying([
        {
          event: 'sources',
          data: {
            conversationId: 'conv-9',
            sources: [{ number: 1, documentTitle: 'FAQ.md', snippet: 'Weekends from 9am.' }],
          },
        },
        { event: 'token', data: { text: 'We open at ' } },
        { event: 'token', data: { text: '9am [1].' } },
        { event: 'done', data: { answered: true, handoff: false, messageId: 'm1' } },
      ]),
      sendFeedback: vi.fn(async () => ({})),
    };
    const { root, visitor } = mountWidget(api);

    await askQuestion(root, 'When do you open?');

    expect(api.ask).toHaveBeenCalledWith(
      { visitorId: 'v_test12345', conversationId: 'conv-1', question: 'When do you open?' },
      expect.any(Object),
    );
    expect(visitor.setConversationId).toHaveBeenCalledWith('conv-9');
    const answer = root.querySelectorAll('.msg.bot')[1];
    expect(answer.querySelector('sup a').textContent).toBe('[1]');
    expect(answer.querySelector('.sources summary').textContent).toBe('Sources (1)');
    expect(answer.querySelector('.snippet').textContent).toBe('Weekends from 9am.');
    expect(answer.querySelector('.cursor')).toBeNull();

    answer.querySelector('[aria-label="Helpful"]').click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(api.sendFeedback).toHaveBeenCalledWith('m1', 'up');
  });

  it('offers the handoff form when the bot cannot answer, and sends it', async () => {
    const api = {
      ask: replaying([
        { event: 'sources', data: { sources: [] } },
        { event: 'token', data: { text: "I'm not sure about that one." } },
        { event: 'done', data: { answered: false, handoff: true } },
      ]),
      sendHandoff: vi.fn(async () => ({})),
    };
    const { root } = mountWidget(api);

    await askQuestion(root, 'Do you sell bicycles?');
    const form = root.querySelector('form.handoff');
    expect(form).not.toBeNull();
    expect(form.querySelector('textarea').value).toBe('Do you sell bicycles?');
    expect(root.querySelector('[aria-label="Helpful"]')).toBeNull();

    form.querySelector('input').value = 'not-an-email';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(form.querySelector('[role="alert"]').textContent).toMatch(/valid email/);
    expect(api.sendHandoff).not.toHaveBeenCalled();

    form.querySelector('input').value = 'guest@mail.com';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(api.sendHandoff).toHaveBeenCalledWith({
      conversationId: 'conv-1',
      email: 'guest@mail.com',
      message: 'Do you sell bicycles?',
    });
    expect(root.textContent).toMatch(/your message is with the team/);
  });

  it('shows a friendly notice when the request fails', async () => {
    const api = {
      ask: vi.fn(async () => {
        throw new Error('Too many messages at once — please wait a moment.');
      }),
    };
    const { root } = mountWidget(api);

    await askQuestion(root, 'Hello?');

    expect(root.querySelector('.notice').textContent).toMatch(/Too many messages/);
  });
});

describe('createApi', () => {
  it('turns HTTP errors into friendly messages and never sends cookies', async () => {
    const fetch = vi.fn(async () => ({ ok: false, status: 403, json: async () => ({}) }));
    const api = createApi({ apiBase: 'https://api.test', siteKey: 'sp_key', fetch });

    await expect(api.getConfig()).rejects.toThrow("This assistant isn't enabled on this site.");
    expect(fetch).toHaveBeenCalledWith(
      'https://api.test/api/widget/config/sp_key',
      expect.objectContaining({ credentials: 'omit' }),
    );
  });
});
