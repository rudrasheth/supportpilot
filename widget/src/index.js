import { createApi } from './api.js';
import { createVisitorStore, readScriptConfig } from './config.js';
import { h } from './dom.js';
import styles from './styles.css?inline';
import { createWidget } from './widget.js';

// Must be read now: document.currentScript is only set while this file first executes.
const script = document.currentScript;

const FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;1,9..144,400&family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500&display=swap';

function warn(message) {
  // eslint-disable-next-line no-console
  console.warn(`[SupportPilot] ${message}`);
}

// Fonts declared inside a shadow root aren't loaded by browsers, so the stylesheet goes in the
// page <head> once. If a site's CSP blocks it, the widget falls back to system fonts.
function loadFonts() {
  if (document.querySelector('link[data-supportpilot-fonts]')) return;
  document.head.append(
    h('link', { rel: 'stylesheet', href: FONTS_URL, 'data-supportpilot-fonts': true }),
  );
}

function whenBodyReady() {
  if (document.body) return Promise.resolve();
  return new Promise((resolve) =>
    document.addEventListener('DOMContentLoaded', resolve, { once: true }),
  );
}

async function boot() {
  const config = readScriptConfig(script);
  if (!config.siteKey) {
    warn('Missing data-site-key on the <script> tag.');
    return;
  }
  // Pasted twice by mistake? Only one widget per page.
  if (window.__supportPilotLoaded) return;
  window.__supportPilotLoaded = true;

  const api = createApi({ ...config, fetch: window.fetch.bind(window) });
  let bot;
  try {
    bot = await api.getConfig();
  } catch (error) {
    // E.g. this domain isn't in the bot's allowed list: stay invisible, explain in the console.
    warn(error.message);
    return;
  }

  await whenBodyReady();
  loadFonts();
  const host = h('div', { id: 'supportpilot-widget' });
  const root = host.attachShadow({ mode: 'open' });
  root.append(h('style', {}, [styles]));
  document.body.append(host);

  createWidget({ root, host, bot, api, visitor: createVisitorStore(config.siteKey) });
}

boot();
