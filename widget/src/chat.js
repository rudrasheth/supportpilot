import { h, icon, ICONS, renderAnswer } from './dom.js';

const MAX_QUESTION = 500;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * The conversation: message log, composer, streaming answers with footnote citations, ratings
 * and the handoff form. Returns `{ element, focusInput, ask }`.
 */
export function createChat({ bot, api, visitor }) {
  let controller = null;
  let answerCount = 0;

  const log = h('div', {
    class: 'log',
    role: 'log',
    'aria-live': 'polite',
    'aria-busy': 'false',
    'aria-label': 'Conversation',
    onClick: followCitation,
  });
  const input = h('textarea', {
    class: 'input',
    rows: 1,
    maxlength: MAX_QUESTION,
    placeholder: 'Ask a question…',
    'aria-label': 'Your question',
    onKeydown: (event) => {
      if (event.key === 'Enter' && !event.shiftKey) submit(event);
    },
  });
  const sendButton = h('button', { class: 'key', type: 'submit' }, [icon(ICONS.send), 'Ask']);
  const composer = h('form', { class: 'composer', onSubmit: submit }, [input, sendButton]);
  const footer = h('div', { class: 'footer' }, [
    h('span', {}, ['Answers from our documents']),
    h('button', { class: 'linkButton', type: 'button', onClick: () => showHandoffForm() }, [
      'Talk to a person',
    ]),
  ]);
  const element = h('div', { class: 'chat' }, [log, composer, footer]);

  log.append(h('div', { class: 'msg bot' }, [bot.greeting]));

  function scrollToEnd() {
    log.scrollTop = log.scrollHeight;
  }

  function setBusy(busy) {
    log.setAttribute('aria-busy', String(busy));
    sendButton.disabled = busy;
  }

  function showNotice(message) {
    log.append(h('div', { class: 'notice', role: 'alert' }, [message]));
    scrollToEnd();
  }

  // Footnote links can't use #fragment navigation inside a shadow root, so handle them here.
  function followCitation(event) {
    const link = event.target.closest?.('.cite a');
    if (!link) return;
    event.preventDefault();
    const note = log.querySelector(`[id="${link.getAttribute('href').slice(1)}"]`);
    if (!note) return;
    note.closest('details').open = true;
    note.scrollIntoView?.({ block: 'nearest' });
  }

  function sourcesBlock(sources, idPrefix) {
    return h('details', { class: 'sources' }, [
      h('summary', {}, [`Sources (${sources.length})`]),
      h(
        'ol',
        { class: 'footnotes' },
        sources.map((source) =>
          h('li', { id: `${idPrefix}-${source.number}` }, [
            h('strong', {}, [source.documentTitle]),
            h('blockquote', { class: 'snippet' }, [source.snippet]),
          ]),
        ),
      ),
    ]);
  }

  function ratingRow(messageId) {
    const status = h('span', { 'aria-live': 'polite' });
    const buttons = [
      ['up', 'Helpful', ICONS.thumbUp],
      ['down', 'Not helpful', ICONS.thumbDown],
    ].map(([rating, label, paths]) =>
      h(
        'button',
        {
          class: 'iconButton',
          type: 'button',
          'aria-label': label,
          'aria-pressed': 'false',
          onClick: async () => {
            buttons.forEach((button) => button.setAttribute('aria-pressed', 'false'));
            try {
              await api.sendFeedback(messageId, rating);
              buttons[rating === 'up' ? 0 : 1].setAttribute('aria-pressed', 'true');
              status.textContent = 'Thanks';
            } catch {
              status.textContent = "Couldn't save that";
            }
          },
        },
        [icon(paths)],
      ),
    );
    return h('div', { class: 'rate' }, [h('span', {}, ['Helpful?']), ...buttons, status]);
  }

  function showHandoffForm(prefill = '') {
    const existing = log.querySelector('.handoff');
    if (existing) {
      existing.querySelector('input').focus();
      return;
    }

    const email = h('input', {
      class: 'input',
      type: 'email',
      autocomplete: 'email',
      maxlength: 254,
      required: true,
    });
    const message = h('textarea', { class: 'input', rows: 3, maxlength: 2000, required: true });
    message.value = prefill;
    const error = h('p', { class: 'notice', role: 'alert', hidden: true });
    const submitButton = h('button', { class: 'key', type: 'submit' }, ['Send to the team']);

    const form = h(
      'form',
      {
        class: 'handoff',
        noValidate: true,
        onSubmit: async (event) => {
          event.preventDefault();
          const problem = !EMAIL_PATTERN.test(email.value.trim())
            ? 'Please enter a valid email.'
            : !message.value.trim() && 'Please add a short message.';
          error.hidden = !problem;
          error.textContent = problem || '';
          if (problem) return;

          submitButton.disabled = true;
          try {
            await api.sendHandoff({
              conversationId: visitor.getConversationId(),
              email: email.value.trim(),
              message: message.value.trim(),
            });
            form.replaceWith(
              h('div', { class: 'msg bot' }, [
                'Thanks — your message is with the team. They’ll reply by email.',
              ]),
            );
          } catch (sendError) {
            error.hidden = false;
            error.textContent = sendError.message;
            submitButton.disabled = false;
          }
        },
      },
      [
        h('p', {}, ['Leave your email and a person will get back to you.']),
        h('label', { class: 'label' }, ['Email', email]),
        h('label', { class: 'label' }, ['Message', message]),
        error,
        submitButton,
      ],
    );
    log.append(form);
    scrollToEnd();
    email.focus();
  }

  function finishAnswer({ bubble, text, answer, sources, done, question, idPrefix }) {
    text.replaceChildren(...renderAnswer(answer.trim(), idPrefix));
    if (sources.length > 0) bubble.append(sourcesBlock(sources, idPrefix));
    if (done.answered && done.messageId) bubble.append(ratingRow(done.messageId));
    if (done.handoff) showHandoffForm(question);
  }

  async function ask(question) {
    controller?.abort();
    const ownController = new AbortController();
    controller = ownController;
    answerCount += 1;
    const idPrefix = `sp-source-${answerCount}`;

    log.append(h('div', { class: 'msg user' }, [question]));
    const text = h('span');
    const cursor = h('span', { class: 'cursor', 'aria-hidden': 'true' }, ['▍']);
    const bubble = h('div', { class: 'msg bot' }, [text, cursor]);
    log.append(bubble);
    scrollToEnd();
    setBusy(true);

    let answer = '';
    let sources = [];
    try {
      await api.ask(
        {
          visitorId: visitor.visitorId,
          conversationId: visitor.getConversationId(),
          question,
        },
        {
          signal: ownController.signal,
          onEvent: ({ event, data }) => {
            if (data?.conversationId) visitor.setConversationId(data.conversationId);
            if (event === 'sources') sources = data.sources;
            if (event === 'token') {
              answer += data.text;
              text.textContent = answer;
              scrollToEnd();
            }
            if (event === 'done') {
              finishAnswer({ bubble, text, answer, sources, done: data, question, idPrefix });
            }
            if (event === 'error') showNotice(data.message);
          },
        },
      );
    } catch (error) {
      if (error.name === 'AbortError') return;
      if (!answer) bubble.remove();
      showNotice(error.message);
    } finally {
      cursor.remove();
      if (controller === ownController) setBusy(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || sendButton.disabled) return;
    input.value = '';
    ask(question);
  }

  return { element, ask, focusInput: () => input.focus() };
}
