import { createChat } from './chat.js';
import { h, icon, ICONS } from './dom.js';

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), summary';

/**
 * Builds the launcher and the panel inside `root` (the shadow root) and wires open/close,
 * Escape and focus. The conversation itself lives in chat.js.
 *
 * @param {object} options
 * @param {ShadowRoot} options.root
 * @param {HTMLElement} options.host the element the shadow root is attached to
 * @param {{ name: string, greeting: string, accentColor: string }} options.bot
 * @param {ReturnType<import('./api.js').createApi>} options.api
 * @param {ReturnType<import('./config.js').createVisitorStore>} options.visitor
 */
export function createWidget({ root, host, bot, api, visitor }) {
  host.dataset.accent = bot.accentColor;

  const chat = createChat({ bot, api, visitor });

  const launcher = h(
    'button',
    {
      class: 'launcher',
      type: 'button',
      'aria-expanded': 'false',
      'aria-controls': 'sp-panel',
      'aria-label': `Ask ${bot.name} a question`,
      onClick: () => toggle(),
    },
    [h('span', { class: 'dot', 'aria-hidden': 'true' }), 'ASK'],
  );

  const closeButton = h(
    'button',
    { class: 'iconButton', type: 'button', 'aria-label': 'Close chat', onClick: () => close() },
    [icon(ICONS.close)],
  );

  const panel = h(
    'section',
    {
      class: 'panel',
      id: 'sp-panel',
      role: 'dialog',
      'aria-label': `Chat with ${bot.name}`,
      hidden: true,
      onKeydown: handleKeydown,
    },
    [
      h('header', { class: 'header' }, [
        h('span', { class: 'dot', 'aria-hidden': 'true' }),
        h('span', { class: 'title' }, [`Line open · ${bot.name}`]),
        closeButton,
      ]),
      chat.element,
    ],
  );

  function isOpen() {
    return !panel.hidden;
  }

  function open() {
    panel.hidden = false;
    launcher.setAttribute('aria-expanded', 'true');
    chat.focusInput();
  }

  function close() {
    panel.hidden = true;
    launcher.setAttribute('aria-expanded', 'false');
    launcher.focus();
  }

  function toggle() {
    if (isOpen()) close();
    else open();
  }

  // Escape closes; Tab cycles inside the panel so keyboard users don't fall onto the host page.
  function handleKeydown(event) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [...panel.querySelectorAll(FOCUSABLE)].filter(
      (el) => !el.closest('[hidden]'),
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable.at(-1);
    const active = root.activeElement;
    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  root.append(panel, launcher);
  return { open, close, toggle, isOpen, launcher, panel, chat };
}
